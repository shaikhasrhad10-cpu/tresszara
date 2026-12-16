/*
# Create Pemberley-style women's clothing store schema

1. New Tables
- `categories`: product categories (e.g. Unstitched, Stitched, New Arrivals)
  - id (uuid pk), name (text), slug (text unique), created_at
- `products`: clothing products
  - id (uuid pk), name (text), slug (text unique), description (text),
    price (numeric), compare_at_price (numeric nullable), category_id (fk),
    image_url (text), gallery (text[]), sizes (text[]), colors (text[]),
    in_stock (bool), is_new (bool), is_bestseller (bool),
    rating (numeric), created_at
- `reviews`: customer testimonials
  - id (uuid pk), product_id (fk nullable), author (text), content (text),
    rating (int), created_at
- `orders`: customer orders
  - id (uuid pk), order_number (text unique), customer_name (text),
    email (text), phone (text), address (text), city (text),
    payment_method (text), subtotal (numeric), shipping (numeric),
    total (numeric), status (text), created_at
- `order_items`: line items per order
  - id (uuid pk), order_id (fk), product_id (fk), product_name (text),
    size (text), color (text), quantity (int), price (numeric)

2. Security
- Enable RLS on all tables.
- Products, categories, reviews: readable by anon + authenticated (public catalog).
- Orders + order_items: insert by anon (guest checkout), read own by authenticated only.
- Grants limited to the verbs each role uses.

3. Notes
- Single-tenant public catalog with guest checkout. No auth screen, so
  anon must be able to read products and create orders.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  price numeric(12,2) NOT NULL DEFAULT 0,
  compare_at_price numeric(12,2),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  image_url text,
  gallery text[],
  sizes text[] DEFAULT ARRAY['S','M','L','XL'],
  colors text[] DEFAULT ARRAY['Default'],
  in_stock boolean NOT NULL DEFAULT true,
  is_new boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  rating numeric(2,1) DEFAULT 5.0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  author text NOT NULL,
  content text NOT NULL,
  rating int NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  payment_method text NOT NULL DEFAULT 'cod',
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  shipping numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  size text,
  color text,
  quantity int NOT NULL DEFAULT 1,
  price numeric(12,2) NOT NULL DEFAULT 0
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Categories: public read
GRANT SELECT ON categories TO anon, authenticated;
DROP POLICY IF EXISTS "public_read_categories" ON categories;
CREATE POLICY "public_read_categories" ON categories FOR SELECT
TO anon, authenticated USING (true);

-- Products: public read
GRANT SELECT ON products TO anon, authenticated;
DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products" ON products FOR SELECT
TO anon, authenticated USING (true);

-- Reviews: public read, authenticated insert
GRANT SELECT ON reviews TO anon, authenticated;
DROP POLICY IF EXISTS "public_read_reviews" ON reviews;
CREATE POLICY "public_read_reviews" ON reviews FOR SELECT
TO anon, authenticated USING (true);

-- Orders: anon can insert (guest checkout); read own by authenticated only.
-- Order numbers are generated client-side; no anon read of others' orders.
GRANT INSERT ON orders TO anon, authenticated;
GRANT SELECT ON orders TO authenticated;

DROP POLICY IF EXISTS "anon_insert_orders" ON orders;
CREATE POLICY "anon_insert_orders" ON orders FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "read_own_orders" ON orders;
CREATE POLICY "read_own_orders" ON orders FOR SELECT
TO authenticated USING (auth.uid()::text = email);

-- Order items: anon insert only (joined via order_id)
GRANT INSERT ON order_items TO anon, authenticated;
DROP POLICY IF EXISTS "anon_insert_order_items" ON order_items;
CREATE POLICY "anon_insert_order_items" ON order_items FOR INSERT
TO anon, authenticated WITH CHECK (true);

-- Seed categories
INSERT INTO categories (name, slug) VALUES
  ('New Arrivals', 'new-arrivals'),
  ('Best Sellers', 'best-sellers'),
  ('Stitched', 'stitched'),
  ('Unstitched', 'unstitched'),
  ('Accessories', 'accessories')
ON CONFLICT (slug) DO NOTHING;

-- Seed products (images from pemberley CDN are publicly accessible product photos)
INSERT INTO products (name, slug, description, price, compare_at_price, category_id, image_url, gallery, in_stock, is_new, is_bestseller, rating, sizes, colors)
SELECT * FROM (VALUES
  ('Zinnia Set', 'zinnia-set', 'A flowing two-piece set in breathable lawn, featuring delicate floral embroidery along the neckline and sleeves.', 6499.00, NULL, (SELECT id FROM categories WHERE slug='new-arrivals'), 'https://www.pemberleystore.com/cdn/shop/files/IMG_2496_1b41f13c-1b76-47af-8b97-f4c02a116e25.jpg?v=1795261248&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/IMG_2496_1b41f13c-1b76-47af-8b97-f4c02a116e25.jpg?v=1795261248&width=1500'], true, true, false, 5.0, ARRAY['S','M','L','XL'], ARRAY['Sky','Ivory']),
  ('Nargis Set', 'nargis-set', 'Elegant three-piece stitched set with intricate thread work and a softly draped dupatta.', 6899.00, NULL, (SELECT id FROM categories WHERE slug='new-arrivals'), 'https://www.pemberleystore.com/cdn/shop/files/IMG_3014_295e5356-7505-4738-ac10-d82039004bf2.jpg?v=1795261112&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/IMG_3014_295e5356-7505-4738-ac10-d82039004bf2.jpg?v=1795261112&width=1500'], true, true, false, 5.0, ARRAY['S','M','L','XL'], ARRAY['Rose','Mint']),
  ('Léna Set', 'lena-set', 'A timeless stitched three-piece in warm earth tones with hand-finished detailing.', 10899.00, 11500.00, (SELECT id FROM categories WHERE slug='best-sellers'), 'https://www.pemberleystore.com/cdn/shop/files/IMG_2478.jpg?v=1794575065&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/IMG_2478.jpg?v=1794575065&width=1500','https://www.pemberleystore.com/cdn/shop/files/IMG_2479.jpg?v=1794575065&width=1500'], true, false, true, 5.0, ARRAY['S','M','L','XL'], ARRAY['Terracotta','Olive']),
  ('Nataliyah Set', 'nataliyah-set', 'A refined stitched three-piece with a softly shimmering dupatta and tailored trousers.', 9499.00, 11500.00, (SELECT id FROM categories WHERE slug='best-sellers'), 'https://www.pemberleystore.com/cdn/shop/files/IMG_2395.jpg?v=1794498358&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/IMG_2395.jpg?v=1794498358&width=1500','https://www.pemberleystore.com/cdn/shop/files/IMG_2391.jpg?v=1794498358&width=1500'], true, false, true, 5.0, ARRAY['S','M','L','XL'], ARRAY['Sage','Pearl']),
  ('Yasmen Set', 'yasmen-set', 'A graceful stitched three-piece in muted lavender with tonal embroidery. Limited stock.', 9499.00, NULL, (SELECT id FROM categories WHERE slug='best-sellers'), 'https://www.pemberleystore.com/cdn/shop/files/IMG_2463.jpg?v=1794746706&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/IMG_2463.jpg?v=1794746706&width=1500','https://www.pemberleystore.com/cdn/shop/files/IMG_2695.jpg?v=1794746705&width=1500'], false, false, true, 5.0, ARRAY['S','M','L','XL'], ARRAY['Lavender','Dove']),
  ('Mushk Set', 'mushk-set', 'A softly structured stitched three-piece in deep mulberry with embroidered borders.', 8499.00, NULL, (SELECT id FROM categories WHERE slug='best-sellers'), 'https://www.pemberleystore.com/cdn/shop/files/4F317C33-7121-4265-AB9B-EB07082045F3.jpg?v=1765806857&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/4F317C33-7121-4265-AB9B-EB07082045F3.jpg?v=1765806857&width=1500','https://www.pemberleystore.com/cdn/shop/files/1FF21796-29AC-41DC-8C3F-0D44F6654E53.jpg?v=1765806857&width=1500'], true, false, true, 5.0, ARRAY['S','M','L','XL'], ARRAY['Mulberry','Charcoal']),
  ('Iris Set', 'iris-set', 'A breezy unstitched lawn suit with a printed dupatta, perfect for everyday wear.', 4999.00, NULL, (SELECT id FROM categories WHERE slug='unstitched'), 'https://www.pemberleystore.com/cdn/shop/files/59E2747C-DEB9-4A64-805D-369772A5134F.jpg?v=1765726719&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/59E2747C-DEB9-4A64-805D-369772A5134F.jpg?v=1765726719&width=1500'], true, false, false, 4.5, ARRAY['Free Size'], ARRAY['Printed']),
  ('Soraya Set', 'soraya-set', 'An unstitched embroidered suit with a chiffon dupatta and a softly glowing palette.', 5499.00, NULL, (SELECT id FROM categories WHERE slug='unstitched'), 'https://www.pemberleystore.com/cdn/shop/files/A1D69D34-3F49-43A5-A56B-D6E0DFF3CC1B.jpg?v=1765726719&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/A1D69D34-3F49-43A5-A56B-D6E0DFF3CC1B.jpg?v=1765726719&width=1500'], true, false, false, 4.5, ARRAY['Free Size'], ARRAY['Gold']),
  ('Dianthus Set', 'dianthus-set', 'A chic stitched co-ord set with delicate pintucks and a relaxed silhouette.', 7999.00, 9500.00, (SELECT id FROM categories WHERE slug='stitched'), 'https://www.pemberleystore.com/cdn/shop/files/4CAFF3DD-0A43-4B43-BBD7-C91E1AB8BA07.jpg?v=1765808491&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/4CAFF3DD-0A43-4B43-BBD7-C91E1AB8BA07.jpg?v=1765808491&width=1500','https://www.pemberleystore.com/cdn/shop/files/33723640-37F2-40AC-BD97-187B4DC705AE.jpg?v=1765808491&width=1500'], true, false, false, 5.0, ARRAY['S','M','L'], ARRAY['Blush','Slate']),
  ('Calla Set', 'calla-set', 'A stitched three-piece with block-printed motifs and a hand-finished hem.', 8999.00, NULL, (SELECT id FROM categories WHERE slug='stitched'), 'https://www.pemberleystore.com/cdn/shop/files/7575C530-19CE-4D3C-AD56-06B1EB576A53.jpg?v=1765808895&width=1500', ARRAY['https://www.pemberleystore.com/cdn/shop/files/7575C530-19CE-4D3C-AD56-06B1EB576A53.jpg?v=1765808895&width=1500','https://www.pemberleystore.com/cdn/shop/files/A49F12DF-9A20-4F87-9620-33F8A49DF441.jpg?v=1765808895&width=1500'], true, false, false, 5.0, ARRAY['S','M','L','XL'], ARRAY['Indigo','Cream'])
) AS v(name, slug, description, price, compare_at_price, category_id, image_url, gallery, in_stock, is_new, is_bestseller, rating, sizes, colors)
ON CONFLICT (slug) DO NOTHING;

-- Seed reviews
INSERT INTO reviews (product_id, author, content, rating)
SELECT id, 'Hijaab Asif', 'Just received the parcel and OH MY GOD! I love it!! The stitching, fitting and the finishing is top notch. Everything on point. I don''t remember being this happy after an online purchase! Money well spent!', 5
FROM products WHERE slug = 'lena-set' ON CONFLICT DO NOTHING;

INSERT INTO reviews (product_id, author, content, rating)
SELECT id, 'Subia Faruqi', 'Just tried on the clothes. Love them! They fit perfectly and the fabric is really good too.', 5
FROM products WHERE slug = 'nataliyah-set' ON CONFLICT DO NOTHING;

INSERT INTO reviews (product_id, author, content, rating)
SELECT id, 'Mahnoor Ijaz', 'The clothes are beautiful and they fit perfectly! I am blown away by the fabric quality. I am so, so happy. I will definitely be ordering again. This is better than anything I would have found instore. Thank you so much!', 5
FROM products WHERE slug = 'mushk-set' ON CONFLICT DO NOTHING;
