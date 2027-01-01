import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@/index.css';
import { CartProvider } from '@/lib/cart';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'AdeClassics — Yoruba Headwear & Clothing', template: '%s | AdeClassics' },
  description: 'Handcrafted Yoruba caps, headwear and tailoring from AdeClassics in Canada. Shop filà, gele, agbada and more — made to order.',
  keywords: ['AdeClassics', 'Ade Classics', 'Ade Classic', 'adeclassic', 'adeclassic.com', 'Yoruba caps', 'filà', 'fila cap', 'gele', 'ipele', 'agbada', 'Nigerian headwear', 'African headwear', 'African fashion Canada', 'Yoruba fashion', 'handcrafted caps', 'Nigerian fashion', 'traditional Yoruba clothing'],
  authors: [{ name: 'AdeClassics' }],
  creator: 'AdeClassics',
  publisher: 'AdeClassics',
  formatDetection: { telephone: false },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_CA',
    url: '/',
    siteName: 'AdeClassics',
    title: 'AdeClassics — Yoruba Headwear & Clothing',
    description: 'Handcrafted Yoruba caps, headwear and tailoring from AdeClassics in Canada. Shop filà, gele, agbada and more — made to order.',
    images: [{ url: '/hero-fila-artisan.jpg', width: 1200, height: 630, alt: 'AdeClassics — Handcrafted Yoruba Headwear' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AdeClassics — Yoruba Headwear & Clothing',
    description: 'Handcrafted Yoruba caps, headwear and tailoring from AdeClassics in Canada.',
    images: ['/hero-fila-artisan.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Store',
  name: 'AdeClassics',
  url: 'https://adeclassic.com',
  description: 'Handcrafted Yoruba caps, headwear and tailoring from AdeClassics in Canada.',
  image: 'https://adeclassic.com/hero-fila-artisan.jpg',
  priceRange: '$$',
  address: { '@type': 'PostalAddress', addressCountry: 'CA' },
  sameAs: [],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
