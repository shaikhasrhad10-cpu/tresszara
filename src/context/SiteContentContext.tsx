import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SiteContent = Record<string, string>;

const DEFAULTS: SiteContent = {
  'announcement': 'Free shipping on orders over ₹10,000 · Cash on delivery across India',
  'hero.eyebrow': 'Tresszara Official Online Store',
  'hero.heading': 'Everyday fashion for women',
  'hero.subtext': 'Quality Fabrics · Exquisite Tailoring · Minimalistic Designs',
  'hero.button': 'Shop Collection',
  'promise1.title': 'Quality Fabrics',
  'promise1.sub': 'Premium lawn, chiffon & cotton blends',
  'promise2.title': 'Exquisite Tailoring',
  'promise2.sub': 'Hand-finished details in every piece',
  'promise3.title': 'Nationwide Delivery',
  'promise3.sub': 'COD available across India',
  'newArrivals.eyebrow': 'Just In',
  'newArrivals.title': 'New Arrivals',
  'newArrivals.sub': 'Grab our latest mid-season designs before they run out!',
  'editorial.eyebrow': 'The Stitched Collection',
  'editorial.heading': 'Crafted to be worn, made to be loved',
  'editorial.button': 'Explore Stitched',
  'bestSellers.eyebrow': 'Most Loved',
  'bestSellers.title': 'Best Sellers',
  'bestSellers.sub': 'Take a look at our most-loved products!',
  'reviews.eyebrow': 'Kind Words',
  'reviews.title': 'Hear From Our Customers!',
  'footer.about': 'Quality fabrics, exquisite tailoring, and minimalistic designs. Everyday fashion for women.',
  'footer.newsletter': 'Subscribe for early access to new collections.',
};

export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(DEFAULTS);

  useEffect(() => {
    supabase.from('site_content').select('key, value').then(({ data }) => {
      if (data) {
        const map: SiteContent = { ...DEFAULTS };
        data.forEach((row: { key: string; value: string }) => {
          map[row.key] = row.value;
        });
        setContent(map);
      }
    });
  }, []);

  return content;
}

export function get(content: SiteContent, key: keyof typeof DEFAULTS | string): string {
  return content[key] ?? DEFAULTS[key] ?? '';
}
