import Shop from '@/views/Shop';
import { colorsOf, listCollections, listProducts } from '@/server/catalogue';
import { getPageContent } from '@/server/content';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shop Yoruba Headwear & Clothing',
  description: 'Shop handcrafted filà caps, gele and traditional clothing from AdeClassics.',
};

/**
 * Three sequential round trips (Neon cold-start safe).
 *
 * Colours are derived from the products already loaded rather than asked for
 * separately.
 */
export default async function Page() {
  const products = await listProducts();
  const collections = await listCollections();
  const shopContent = await getPageContent('shop');

  return <Shop products={products} collections={collections} colors={colorsOf(products)} shopContent={shopContent} />;
}
