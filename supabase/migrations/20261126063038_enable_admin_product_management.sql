/*
# Enable product management and image uploads for Tresszara admin

1. Purpose
- The new Tresszara Admin page lets the store owner add, edit, and delete products
  directly in the browser, including uploading product photos.
- This migration opens the required write access on the products table for the
  anon role (the storefront has no sign-in screen) and creates a public storage
  bucket for product images.

2. Products table — new policies
- INSERT, UPDATE, DELETE policies added for anon + authenticated.
- SELECT remains public (already present).
- This is a single-tenant store with no auth; the admin page is reached via a
  private URL (#/admin) and is intentionally open at the database level so the
  anon-key client can manage the catalog. A real sign-in flow can be added later.

3. New storage bucket
- `product-images` bucket, public read so product photos load on the storefront.
- Storage policies: anyone can read; anon + authenticated can upload/update/delete
  objects (used by the admin page to add and replace product photos).

4. Grants
- GRANT INSERT, UPDATE, DELETE on products to anon, authenticated.

5. Notes
- No existing data is removed or altered.
- Safe to re-run (policies dropped before recreate).
*/

-- Products: allow anon + authenticated to manage catalog rows
GRANT INSERT, UPDATE, DELETE ON products TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_products" ON products;
CREATE POLICY "anon_insert_products" ON products FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_products" ON products;
CREATE POLICY "anon_update_products" ON products FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_products" ON products;
CREATE POLICY "anon_delete_products" ON products FOR DELETE
TO anon, authenticated USING (true);

-- Storage bucket for product images (public read)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Public read of product images
DROP POLICY IF EXISTS "public_read_product_images" ON storage.objects;
CREATE POLICY "public_read_product_images" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'product-images');

-- Anon + authenticated can upload/update/delete product images
DROP POLICY IF EXISTS "anon_upload_product_images" ON storage.objects;
CREATE POLICY "anon_upload_product_images" ON storage.objects
FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "anon_update_product_images" ON storage.objects;
CREATE POLICY "anon_update_product_images" ON storage.objects
FOR UPDATE TO anon, authenticated
USING (bucket_id = 'product-images') WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "anon_delete_product_images" ON storage.objects;
CREATE POLICY "anon_delete_product_images" ON storage.objects
FOR DELETE TO anon, authenticated
USING (bucket_id = 'product-images');
