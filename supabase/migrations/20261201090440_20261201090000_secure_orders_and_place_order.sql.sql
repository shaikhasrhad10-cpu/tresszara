/*
# Secure order creation and store order access

1. Purpose
- Fix checkout failures caused by returning a newly created order through a public client request.
- Keep customer order details private from anonymous shoppers.
- Provide one server-side operation that validates order contents, recalculates prices, and creates the order atomically.

2. Database changes
- No tables or columns are added.
- Existing `orders` rows remain intact.
- Existing `order_items` rows remain intact.
- Adds the `place_order` function, which returns only the created order identifier and order number.

3. Security changes
- Anonymous users can no longer directly insert, read, update, or delete orders.
- Authenticated store-team users can read orders and order items for the dashboard.
- Anonymous shoppers can call only the validated `place_order` function to submit checkout orders.
- Direct client writes to `order_items` are removed; the function creates them using trusted product prices.
- The function uses a fixed search path and does not expose database error details to the browser.

4. Important notes
- Product prices, quantities, shipping, and totals are recalculated inside the database.
- Supported payment methods are `cod` and `card`.
- Free shipping starts at ₹10,000 and otherwise costs ₹250.
*/

CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_email text,
  p_phone text,
  p_address text,
  p_city text,
  p_payment_method text,
  p_items jsonb
)
RETURNS TABLE(order_id uuid, order_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric := 0;
  v_shipping numeric := 0;
  v_total numeric := 0;
  v_item jsonb;
  v_product products%ROWTYPE;
  v_quantity integer;
  v_size text;
  v_color text;
BEGIN
  IF length(trim(coalesce(p_customer_name, ''))) < 2
     OR length(trim(coalesce(p_address, ''))) < 5
     OR length(trim(coalesce(p_city, ''))) < 2
     OR p_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
     OR length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 10
     OR p_payment_method NOT IN ('cod', 'card')
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) < 1
  THEN
    RAISE EXCEPTION 'Invalid order details';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_quantity := (v_item->>'quantity')::integer;
    v_size := nullif(trim(v_item->>'size'), '');
    v_color := nullif(trim(v_item->>'color'), '');

    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 20 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO v_product
    FROM products
    WHERE id = (v_item->>'product_id')::uuid
      AND in_stock = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product unavailable';
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_quantity);
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= 10000 THEN 0 ELSE 250 END;
  v_total := v_subtotal + v_shipping;
  v_order_number := 'TRZ-' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 10));

  INSERT INTO orders (
    order_number,
    customer_name,
    email,
    phone,
    address,
    city,
    payment_method,
    subtotal,
    shipping,
    total,
    status
  ) VALUES (
    v_order_number,
    trim(p_customer_name),
    lower(trim(p_email)),
    trim(p_phone),
    trim(p_address),
    trim(p_city),
    p_payment_method,
    v_subtotal,
    v_shipping,
    v_total,
    CASE WHEN p_payment_method = 'cod' THEN 'confirmed' ELSE 'paid' END
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product
    FROM products
    WHERE id = (v_item->>'product_id')::uuid;

    INSERT INTO order_items (
      order_id,
      product_id,
      product_name,
      size,
      color,
      quantity,
      price
    ) VALUES (
      v_order_id,
      v_product.id,
      v_product.name,
      nullif(trim(v_item->>'size'), ''),
      nullif(trim(v_item->>'color'), ''),
      (v_item->>'quantity')::integer,
      v_product.price
    );
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) TO anon, authenticated;

REVOKE INSERT, SELECT, UPDATE, DELETE ON public.orders FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.orders FROM authenticated;
GRANT SELECT ON public.orders TO authenticated;

DROP POLICY IF EXISTS "anon_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "read_own_orders" ON public.orders;
DROP POLICY IF EXISTS "store_team_read_orders" ON public.orders;
CREATE POLICY "store_team_read_orders"
ON public.orders FOR SELECT
TO authenticated
USING (true);

REVOKE INSERT, SELECT, UPDATE, DELETE ON public.order_items FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.order_items FROM authenticated;
GRANT SELECT ON public.order_items TO authenticated;

DROP POLICY IF EXISTS "anon_insert_order_items" ON public.order_items;
DROP POLICY IF EXISTS "store_team_read_order_items" ON public.order_items;
CREATE POLICY "store_team_read_order_items"
ON public.order_items FOR SELECT
TO authenticated
USING (true);