/*
# Fix order number generation

1. Purpose
- Make secure checkout work on the current database extension set.

2. Database changes
- Replaces the order-number expression inside `place_order`.
- No tables, columns, or existing order rows are changed.

3. Security changes
- Keeps the existing server-side validation, price recalculation, and access controls unchanged.
- Uses the built-in UUID generator instead of an unavailable byte-generation function.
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
    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 20 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::uuid
      AND in_stock = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product unavailable';
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_quantity);
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= 10000 THEN 0 ELSE 250 END;
  v_total := v_subtotal + v_shipping;
  v_order_number := 'TRZ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  INSERT INTO public.orders (
    order_number, customer_name, email, phone, address, city,
    payment_method, subtotal, shipping, total, status
  ) VALUES (
    v_order_number, trim(p_customer_name), lower(trim(p_email)), trim(p_phone),
    trim(p_address), trim(p_city), p_payment_method, v_subtotal, v_shipping,
    v_total, CASE WHEN p_payment_method = 'cod' THEN 'confirmed' ELSE 'paid' END
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_product FROM public.products WHERE id = (v_item->>'product_id')::uuid;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, size, color, quantity, price
    ) VALUES (
      v_order_id, v_product.id, v_product.name,
      nullif(trim(v_item->>'size'), ''), nullif(trim(v_item->>'color'), ''),
      (v_item->>'quantity')::integer, v_product.price
    );
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) TO anon, authenticated;