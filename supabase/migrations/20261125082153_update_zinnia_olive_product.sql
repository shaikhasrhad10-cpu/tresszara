/*
# Update featured product to olive embroidered set

1. Modified Data
- `products` row with slug `zinnia-set`
- Rename the product to `Olive Embroidered Set` so the catalog matches the uploaded image.
- Update the description to describe the olive-green embroidered three-piece outfit visible in the photo.
- Replace the previous color choices with a single `Olive` color option.
- Keep the existing price, product slug, stock status, category, and uploaded-image display behavior unchanged.

2. Security
- No tables, policies, grants, or access rules are changed.
- The existing public catalog read policy continues to apply.

3. Important Notes
- This is a non-destructive data update and does not remove products or customer orders.
- The storefront continues to use the uploaded image for this product in the card, detail page, cart, and checkout.
*/

UPDATE products
SET
  name = 'Olive Embroidered Set',
  description = 'A graceful olive-green three-piece set with intricate ivory embroidery, a long flowing silhouette, tailored trousers, and a softly draped matching dupatta.',
  colors = ARRAY['Olive']::text[]
WHERE slug = 'zinnia-set';
