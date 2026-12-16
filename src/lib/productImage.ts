import type { Product } from '@/types';

export function getProductImage(product: Pick<Product, 'slug' | 'image_url'>): string | null {
  return product.image_url;
}
