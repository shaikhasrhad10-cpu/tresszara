/*
  Lock down catalog, content, storage, and customer-order access.

  This migration removes legacy anonymous write policies from earlier migrations.
  Public catalog/content/image reads remain available; mutations require a
  database-validated store administrator.
*/

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS confirmation_token text;

UPDATE public.orders
SET confirmation_token = replace(gen_random_uuid()::text, '-', '')
  || replace(gen_random_uuid()::text, '-', '')
WHERE confirmation_token IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS orders_confirmation_token_key
  ON public.orders (confirmation_token)
  WHERE confirmation_token IS NOT NULL;

-- Remove legacy public catalog/content mutations before re-granting admin-only access.
REVOKE INSERT, UPDATE, DELETE ON public.products FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.categories FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.site_content FROM anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products, public.categories, public.site_content TO authenticated;

DROP POLICY IF EXISTS "anon_insert_products" ON public.products;
DROP POLICY IF EXISTS "anon_update_products" ON public.products;
DROP POLICY IF EXISTS "anon_delete_products" ON public.products;
DROP POLICY IF EXISTS "admin_manage_products" ON public.products;
CREATE POLICY "admin_manage_products"
ON public.products FOR ALL
TO authenticated
USING (public.is_store_admin())
WITH CHECK (public.is_store_admin());

DROP POLICY IF EXISTS "admin_manage_categories" ON public.categories;
CREATE POLICY "admin_manage_categories"
ON public.categories FOR ALL
TO authenticated
USING (public.is_store_admin())
WITH CHECK (public.is_store_admin());

DROP POLICY IF EXISTS "anon_insert_site_content" ON public.site_content;
DROP POLICY IF EXISTS "anon_update_site_content" ON public.site_content;
DROP POLICY IF EXISTS "anon_delete_site_content" ON public.site_content;
DROP POLICY IF EXISTS "admin_manage_site_content" ON public.site_content;
CREATE POLICY "admin_manage_site_content"
ON public.site_content FOR ALL
TO authenticated
USING (public.is_store_admin())
WITH CHECK (public.is_store_admin());

-- Product images are public-read assets, but only store admins may mutate them.
DROP POLICY IF EXISTS "anon_upload_product_images" ON storage.objects;
DROP POLICY IF EXISTS "anon_update_product_images" ON storage.objects;
DROP POLICY IF EXISTS "anon_delete_product_images" ON storage.objects;
DROP POLICY IF EXISTS "admin_manage_product_images" ON storage.objects;
CREATE POLICY "admin_manage_product_images" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'product-images' AND public.is_store_admin())
WITH CHECK (bucket_id = 'product-images' AND public.is_store_admin());

-- Orders are created only by the validated SECURITY DEFINER function below.
REVOKE INSERT, UPDATE, DELETE ON public.orders FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.order_items FROM anon, authenticated;
GRANT SELECT ON public.orders, public.order_items TO authenticated;
DROP POLICY IF EXISTS "anon_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "read_own_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_insert_order_items" ON public.order_items;

DROP POLICY IF EXISTS "store_team_read_orders" ON public.orders;
CREATE POLICY "store_team_read_orders"
ON public.orders FOR SELECT
TO authenticated
USING (public.is_store_admin());

DROP POLICY IF EXISTS "store_team_read_order_items" ON public.order_items;
CREATE POLICY "store_team_read_order_items"
ON public.order_items FOR SELECT
TO authenticated
USING (public.is_store_admin());

-- Customer order history is linked to the authenticated user, not a typed email.
DROP POLICY IF EXISTS "customer_read_own_orders" ON public.orders;
CREATE POLICY "customer_read_own_orders"
ON public.orders FOR SELECT
TO authenticated
USING (customer_user_id = auth.uid());

DROP POLICY IF EXISTS "customer_read_own_order_items" ON public.order_items;
CREATE POLICY "customer_read_own_order_items"
ON public.order_items FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.orders
    WHERE public.orders.id = public.order_items.order_id
      AND public.orders.customer_user_id = auth.uid()
  )
);

-- The old order function marked a demo card flow as paid. Only COD is accepted
-- until a verified Razorpay payment path is installed.
DROP FUNCTION IF EXISTS public.place_order(text, text, text, text, text, text, jsonb);
CREATE FUNCTION public.place_order(
  p_customer_name text,
  p_email text,
  p_phone text,
  p_address text,
  p_city text,
  p_payment_method text,
  p_items jsonb
)
RETURNS TABLE(order_id uuid, order_number text, confirmation_token text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
  v_order_number text;
  v_confirmation_token text;
  v_subtotal numeric := 0;
  v_shipping numeric := 0;
  v_total numeric := 0;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_quantity integer;
BEGIN
  IF length(trim(coalesce(p_customer_name, ''))) < 2
     OR length(trim(coalesce(p_address, ''))) < 5
     OR length(trim(coalesce(p_city, ''))) < 2
     OR p_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
     OR length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 10
     OR p_payment_method <> 'cod'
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
  v_confirmation_token := replace(gen_random_uuid()::text, '-', '')
    || replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.orders (
    order_number, confirmation_token, customer_user_id, customer_name, email,
    phone, address, city, payment_method, subtotal, shipping, total, status
  ) VALUES (
    v_order_number, v_confirmation_token, auth.uid(), trim(p_customer_name),
    lower(trim(p_email)), trim(p_phone), trim(p_address), trim(p_city),
    'cod', v_subtotal, v_shipping, v_total, 'confirmed'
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

  RETURN QUERY SELECT v_order_id, v_order_number, v_confirmation_token;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, text, text, jsonb) TO anon, authenticated;

-- A confirmation token is required; the public order number alone is not enough.
DROP FUNCTION IF EXISTS public.get_order_confirmation(text);
CREATE FUNCTION public.get_order_confirmation(
  p_order_number text,
  p_confirmation_token text
)
RETURNS TABLE(
  order_number text,
  customer_name text,
  city text,
  payment_method text,
  total numeric,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.order_number, o.customer_name, o.city, o.payment_method, o.total, o.status
  FROM public.orders AS o
  WHERE o.order_number = p_order_number
    AND o.confirmation_token = p_confirmation_token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_order_confirmation(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_order_confirmation(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_confirmation(text, text) TO anon, authenticated;
