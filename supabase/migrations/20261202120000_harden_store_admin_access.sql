/*
  Store operator hardening.

  Add the owner's authenticated user id to public.store_admins once during setup:
    INSERT INTO public.store_admins (user_id, email)
    SELECT id, email FROM auth.users WHERE email = 'owner@example.com';

  Replace the example address with the real operator email before applying.
*/

CREATE TABLE IF NOT EXISTS public.store_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.store_admins FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_store_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.store_admins
    WHERE user_id = auth.uid()
      AND lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE ALL ON FUNCTION public.is_store_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_store_admin() TO authenticated;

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

DROP POLICY IF EXISTS "admin_manage_site_content" ON public.site_content;
CREATE POLICY "admin_manage_site_content"
ON public.site_content FOR ALL
TO authenticated
USING (public.is_store_admin())
WITH CHECK (public.is_store_admin());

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

CREATE POLICY "customer_read_own_orders"
ON public.orders FOR SELECT
TO authenticated
USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE POLICY "customer_read_own_order_items"
ON public.order_items FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.orders
    WHERE public.orders.id = public.order_items.order_id
      AND lower(public.orders.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
);
