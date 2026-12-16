/*
# Add private order confirmation lookup

1. Purpose
- Keep the customer confirmation page working after direct public order reads are removed.
- Return only the fields needed for a confirmation screen.

2. Database changes
- No tables or columns are added.
- Adds `get_order_confirmation`, which looks up one order by its high-entropy order number.

3. Security changes
- The function is the only public confirmation read path.
- It returns confirmation-safe fields only and does not return address, phone, order items, or internal columns.
- Direct SELECT access to `orders` remains restricted to authenticated store users.
*/

CREATE OR REPLACE FUNCTION public.get_order_confirmation(p_order_number text)
RETURNS TABLE(
  order_number text,
  customer_name text,
  email text,
  city text,
  payment_method text,
  total numeric,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.order_number, o.customer_name, o.email, o.city, o.payment_method, o.total, o.status
  FROM public.orders AS o
  WHERE o.order_number = p_order_number
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_order_confirmation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_confirmation(text) TO anon, authenticated;