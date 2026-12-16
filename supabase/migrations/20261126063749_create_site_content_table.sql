/*
# Create site_content table for editable marketing text

1. Purpose
- The Tresszara Admin page now has a "Site Content" tab where the store owner
  can edit all marketing text on the website (hero headlines, promise strip,
  section titles, footer text, announcement bar, etc.) directly from the
  browser — no code changes needed.

2. New Table
- `site_content`
  - id (uuid pk)
  - key (text, unique) — identifier like 'hero.heading'
  - value (text) — the editable text shown on the site
  - updated_at (timestamptz)

3. Security
- RLS enabled.
- SELECT public (anon + authenticated) so the storefront can read all text.
- INSERT, UPDATE, DELETE for anon + authenticated (admin page writes).
- Grants: SELECT to anon, authenticated; INSERT/UPDATE/DELETE to anon, authenticated.

4. Seeded Content
- All default marketing text from the homepage, footer, and header announcement
  bar is seeded so the site shows identical text before any edits.

5. Notes
- Safe to re-run (ON CONFLICT DO NOTHING on key).
- No existing tables or data altered.
*/

CREATE TABLE IF NOT EXISTS site_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON site_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON site_content TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_site_content" ON site_content;
CREATE POLICY "public_read_site_content" ON site_content FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_site_content" ON site_content;
CREATE POLICY "anon_insert_site_content" ON site_content FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_site_content" ON site_content;
CREATE POLICY "anon_update_site_content" ON site_content FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_site_content" ON site_content;
CREATE POLICY "anon_delete_site_content" ON site_content FOR DELETE
TO anon, authenticated USING (true);

-- Seed all editable text with current defaults
INSERT INTO site_content (key, value) VALUES
  ('announcement', 'Free shipping on orders over Rs.10,000 · Cash on delivery available'),
  ('hero.eyebrow', 'Tresszara Official Online Store'),
  ('hero.heading', 'Everyday fashion for women'),
  ('hero.subtext', 'Quality Fabrics · Exquisite Tailoring · Minimalistic Designs'),
  ('hero.button', 'Shop Collection'),
  ('promise1.title', 'Quality Fabrics'),
  ('promise1.sub', 'Premium lawn, chiffon & cotton blends'),
  ('promise2.title', 'Exquisite Tailoring'),
  ('promise2.sub', 'Hand-finished details in every piece'),
  ('promise3.title', 'Nationwide Delivery'),
  ('promise3.sub', 'COD available across Pakistan'),
  ('newArrivals.eyebrow', 'Just In'),
  ('newArrivals.title', 'New Arrivals'),
  ('newArrivals.sub', 'Grab our latest mid-season designs before they run out!'),
  ('editorial.eyebrow', 'The Stitched Collection'),
  ('editorial.heading', 'Crafted to be worn, made to be loved'),
  ('editorial.button', 'Explore Stitched'),
  ('bestSellers.eyebrow', 'Most Loved'),
  ('bestSellers.title', 'Best Sellers'),
  ('bestSellers.sub', 'Take a look at our most-loved products!'),
  ('reviews.eyebrow', 'Kind Words'),
  ('reviews.title', 'Hear From Our Customers!'),
  ('footer.about', 'Quality fabrics, exquisite tailoring, and minimalistic designs. Everyday fashion for women.'),
  ('footer.newsletter', 'Subscribe for early access to new collections.')
ON CONFLICT (key) DO NOTHING;
