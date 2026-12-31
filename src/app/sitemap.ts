import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { listProducts, listCollections } from '@/server/catalogue';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/lookbook`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/help`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/custom-order`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/privacy-policy`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/escrow-protection`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ];

  let productPages: MetadataRoute.Sitemap = [];
  let collectionPages: MetadataRoute.Sitemap = [];

  try {
    const products = await listProducts();
    productPages = products.map(p => ({
      url: `${base}/product/${p.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

    const collections = await listCollections();
    collectionPages = collections.map(c => ({
      url: `${base}/collections/${c.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
  } catch {
    // Catalogue unavailable — sitemap still serves the static pages.
  }

  return [...staticPages, ...collectionPages, ...productPages];
}
