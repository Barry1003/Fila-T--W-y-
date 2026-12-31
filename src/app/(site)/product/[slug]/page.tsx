import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Product from '@/views/Product';
import { getProductBySlug, listProducts } from '@/server/catalogue';
import { getCurrentUser } from '@/server/auth';
import { isInWishlist } from '@/server/account';
import { listProductReviews } from '@/server/reviews';
import { siteUrl } from '@/lib/site';
import { ogImageUrl } from '@/server/storage';
import { getPageContent } from '@/server/content';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  const base = siteUrl();

  if (!product) {
    return { metadataBase: new URL(base), title: { absolute: 'Product not found | AdeClassics' } };
  }

  const title = product.metaTitle?.trim() || `${product.title} — AdeClassics`;
  const description = product.metaDescription?.trim() || `${product.title}${product.colors.length ? ` in ${product.colors.join(', ')}` : ''}. Handcrafted, from AdeClassics in Canada — CAD $${product.priceCad.toLocaleString()}.`;
  const path = `/product/${product.slug}`;

  // A static, pre-baked file on Appwrite's CDN — no render on the scraper's
  // fetch, which is what WhatsApp's on-device fetcher needs. Baked on save and
  // by the backfill; the ./og.jpg route re-creates it on access as a fallback.
  const ogImage = ogImageUrl(product.id);
  const image = {
    url: ogImage,
    secureUrl: ogImage,
    width: 1200,
    height: 630,
    type: 'image/jpeg',
    alt: title,
  };

  return {
    metadataBase: new URL(base),
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      url: path,
      siteName: 'AdeClassics',
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  // Same category first, then the rest of the catalogue, so a quiet category
  // still fills the row.
  const all = await listProducts();
  const related = [
    ...all.filter(p => p.category === product.category && p.id !== product.id),
    ...all.filter(p => p.category !== product.category),
  ].slice(0, 4);

  const user = await getCurrentUser().catch(() => null);
  const inWishlist = user ? await isInWishlist(user.id, product.id) : false;
  const reviews = await listProductReviews(product.id);
  const shippingContent = await getPageContent('shipping');

  const base = siteUrl();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description || `${product.title} from AdeClassics`,
    image: product.imageUrl,
    url: `${base}/product/${product.slug}`,
    brand: { '@type': 'Brand', name: 'AdeClassics' },
    offers: {
      '@type': 'Offer',
      price: product.priceCad,
      priceCurrency: 'CAD',
      availability: product.tag === 'SOLD OUT' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      url: `${base}/product/${product.slug}`,
    },
    ...(reviews.average > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: reviews.average,
        reviewCount: reviews.count,
      },
    }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Product
        product={product}
        related={related}
        inWishlist={inWishlist}
        signedIn={Boolean(user)}
        reviews={reviews}
        shareBaseUrl={base}
        shippingContent={shippingContent}
      />
    </>
  );
}
