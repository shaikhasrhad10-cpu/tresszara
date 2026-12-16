/*
# Point Zinnia product image to uploaded photo

1. Purpose
- The Zinnia product previously used a special-case image override in code.
- Moving the image reference into the database so the admin page can manage it
  like every other product.

2. Modified Data
- products row with slug 'zinnia-set': image_url and gallery set to the uploaded
  photo path '/ChatGPT_Image_Jul_12,_2026,_11_05_43_PM.png'.

3. Notes
- Non-destructive UPDATE only. No rows removed.
*/

UPDATE products
SET
  image_url = '/ChatGPT_Image_Jul_12,_2026,_11_05_43_PM.png',
  gallery = ARRAY['/ChatGPT_Image_Jul_12,_2026,_11_05_43_PM.png']::text[]
WHERE slug = 'zinnia-set';
