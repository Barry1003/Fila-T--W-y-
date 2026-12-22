import 'server-only';
import { unstable_cache } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { withDbRetry } from './db';
import { getPageContent } from './content';

/**
 * Reading the catalogue.
 *
 * Prisma rows are mapped to a flat shape the views can render directly:
 * Decimal becomes a number, the first image becomes a URL, variants become a
 * list of sizes. Views should not be handling Prisma types or Decimals.
 */

export type CatalogueProduct = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  collectionSlug: string | null;
  collectionName: string | null;
  tag: 'NEW' | 'SOLD OUT' | 'MADE TO ORDER' | 'TRENDING' | null;
  featured: boolean;
  priceCad: number;
  metaTitle: string | null;
  metaDescription: string | null;
  /** The first image — the card thumbnail and cart snapshot. */
  imageUrl: string;
  imagePosition: string;
  /** Every image, with the colour it belongs to (null = shown for all colours). */
  images: { url: string; color: string | null; objectPosition: string }[];
  colors: string[];
  variants: { size: string; color: string; inStock: boolean }[];
  inStock: boolean;
};

/** What the console's product table needs, beyond what shoppers see. */
export type ConsoleProduct = CatalogueProduct & {
  status: 'DRAFT' | 'PUBLISHED';
  /** Summed across variants — the console shows one number per product. */
  stock: number;
};

export type CatalogueCollection = {
  slug: string;
  name: string;
  tagline: string;
  blurb: string;
  categories: string[];
};

const PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1763823133159-c6f8ec380e33?w=900&h=1200&fit=crop&auto=format';

const TAG_LABELS = {
  NEW: 'NEW',
  SOLD_OUT: 'SOLD OUT',
  MADE_TO_ORDER: 'MADE TO ORDER',
} as const;

const productSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  tag: true,
  inStock: true,
  priceCad: true,
  metaTitle: true,
  metaDescription: true,
  publishedAt: true,
  featured: true,
  displayOrder: true,
  status: true,
  images: { select: { url: true, color: true, focalX: true, focalY: true }, orderBy: { position: 'asc' } },
  variants: { select: { size: true, color: true, stock: true }, orderBy: { id: 'asc' } },
  category: {
    select: { name: true, parent: { select: { slug: true, name: true } } },
  },
  _count: { select: { orderItems: true } },
} as const;

type ProductRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  tag: keyof typeof TAG_LABELS;
  inStock: boolean;
  priceCad: unknown;
  metaTitle: string | null;
  metaDescription: string | null;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt: Date | null;
  featured: boolean;
  displayOrder: number;
  images: { url: string; color: string | null; focalX: number; focalY: number }[];
  variants: { size: string; color: string; stock: number }[];
  category: { name: string; parent: { slug: string; name: string } | null };
  _count?: { orderItems: number };
};

function toCatalogueProduct(row: ProductRow, computedTag?: CatalogueProduct['tag']): CatalogueProduct {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category.name,
    collectionSlug: row.category.parent?.slug ?? null,
    collectionName: row.category.parent?.name ?? null,
    tag: computedTag !== undefined ? computedTag : (row.tag ? TAG_LABELS[row.tag as keyof typeof TAG_LABELS] : null),
    featured: row.featured,
    priceCad: Number(row.priceCad),
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    imageUrl: row.images[0]?.url ?? PLACEHOLDER_IMAGE,
    imagePosition: row.images[0] ? `${row.images[0].focalX}% ${row.images[0].focalY}%` : '50% 50%',
    images: row.images.map(image => ({ url: image.url, color: image.color, objectPosition: `${image.focalX}% ${image.focalY}%` })),
    colors: [...new Set(row.variants.map(v => v.color))].sort(),
    variants: row.variants.map(v => ({ size: v.size, color: v.color, inStock: v.stock > 0 })),
    inStock: row.inStock,
  };
}

/**
 * Caching, and why.
 *
 * Neon suspends idle computes and the connection that wakes one usually fails,
 * so querying per request makes every visitor gamble on a cold start. Cached,
 * the database is touched about once a minute and a blip during revalidation
 * serves the previous result instead of an error.
 *
 * Call revalidateTag(CATALOGUE_TAG) after any write so the console's edits
 * appear on the storefront immediately.
 */
export const CATALOGUE_TAG = 'catalogue';
const CACHE = { tags: [CATALOGUE_TAG], revalidate: 60 };

/** Published products only — drafts are the owner's business, not a shopper's. */
export const listProducts = unstable_cache(
  async (): Promise<CatalogueProduct[]> => {
    const settings = await getPageContent('catalogue');
    const newCutoff = new Date(Date.now() - settings.newDaysThreshold * 86_400_000);

    const rows = (await withDbRetry('list products', () =>
      prisma.product.findMany({
        where: { status: 'PUBLISHED' },
        select: productSelect,
        orderBy: [{ displayOrder: 'desc' }, { createdAt: 'desc' }],
      })
    )) as unknown as ProductRow[];

    let maxOrders = 0;
    let trendingId: string | null = null;
    for (const row of rows) {
      if (row.inStock && row.tag !== 'MADE_TO_ORDER' && row.tag !== 'SOLD_OUT') {
        const orders = row._count?.orderItems ?? 0;
        if (orders > maxOrders) {
          maxOrders = orders;
          trendingId = row.id;
        }
      }
    }

    return rows.map((row) => {
      let dynamicTag: CatalogueProduct['tag'] = row.tag ? TAG_LABELS[row.tag as keyof typeof TAG_LABELS] : null;

      if (!row.inStock) {
        dynamicTag = 'SOLD OUT';
      } else if (!row.tag || row.tag === 'NEW') {
        if (row.id === trendingId && maxOrders > 0) {
          dynamicTag = 'TRENDING';
        } else if (row.publishedAt && row.publishedAt > newCutoff) {
          dynamicTag = 'NEW';
        } else {
          dynamicTag = null;
        }
      }

      return toCatalogueProduct(row, dynamicTag);
    });
  },
  ['catalogue:products'],
  CACHE
);

/**
 * Every product, drafts included, with stock and status.
 *
 * Deliberately not cached: the console must show an edit the moment it saves.
 */
export async function listProductsForConsole(): Promise<ConsoleProduct[]> {
  const rows = await withDbRetry('list products for console', () =>
    prisma.product.findMany({ select: productSelect, orderBy: { createdAt: 'desc' } })
  );

  return (rows as unknown as ProductRow[]).map(row => ({
    ...toCatalogueProduct(row),
    status: row.status,
    stock: row.variants.reduce((total, v) => total + v.stock, 0),
  }));
}

export const getProductBySlug = async (slug: string): Promise<CatalogueProduct | null> => {
  const all = await listProducts();
  return all.find(p => p.slug === slug) ?? null;
};

/** Collections with their categories, in display order. */
export const listCollections = unstable_cache(
  async (): Promise<CatalogueCollection[]> => {
  const rows = await withDbRetry('list collections', () =>
    prisma.category.findMany({
      where: { parentId: null },
      orderBy: { position: 'asc' },
      select: {
        slug: true,
        name: true,
        tagline: true,
        blurb: true,
        children: { orderBy: { position: 'asc' }, select: { name: true } },
      },
    })
  );

  return rows.map(c => ({
    slug: c.slug,
    name: c.name,
    tagline: c.tagline ?? '',
    blurb: c.blurb ?? '',
    categories: c.children.map(child => child.name),
  }));
  },
  ['catalogue:collections'],
  CACHE
);

/** Colours present in a set of products, so the filter never offers a dead option. */
export function colorsOf(products: CatalogueProduct[]): string[] {
  return [...new Set(products.flatMap(p => p.colors))].sort();
}

/**
 * One product in the shape the console's form edits.
 *
 * Separate from CatalogueProduct because the form needs what shoppers never
 * see — the draft status, the meta fields, stock per size, every image rather
 * than the first — and needs ids rather than names to write back.
 */
export type ProductForEdit = {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  priceCadCents: number;
  productionDays: string;
  tag: 'NEW' | 'MADE_TO_ORDER' | 'SOLD_OUT' | null;
  status: 'DRAFT' | 'PUBLISHED';
  featured: boolean;
  displayOrder: number;
  metaTitle: string;
  metaDescription: string;
  /** Each image and the colour it is tied to; "" means shown for all colours. */
  images: { url: string; color: string; focalX: number; focalY: number }[];
  variants: { size: string; color: string; stock: number }[];
};

/** A leaf category, grouped under its collection for the form's picker. */
export type CategoryOption = {
  id: string;
  name: string;
  collectionName: string;
};

export async function getProductForEdit(id: string): Promise<ProductForEdit | null> {
  const row = await withDbRetry('get product for edit', () =>
    prisma.product.findUnique({
      where: { id },
      select: {
        id: true, title: true, description: true, categoryId: true,
        priceCad: true, productionDays: true, tag: true, status: true,
        featured: true, displayOrder: true,
        metaTitle: true, metaDescription: true,
        images: { select: { url: true, color: true, focalX: true, focalY: true }, orderBy: { position: 'asc' } },
        variants: { select: { size: true, color: true, stock: true }, orderBy: { size: 'asc' } },
      },
    })
  );

  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    categoryId: row.categoryId,
    priceCadCents: Math.round(Number(row.priceCad) * 100),
    productionDays: row.productionDays ?? '',
    tag: row.tag,
    status: row.status,
    featured: row.featured,
    displayOrder: row.displayOrder,
    metaTitle: row.metaTitle ?? '',
    metaDescription: row.metaDescription ?? '',
    images: row.images.map(image => ({ url: image.url, color: image.color ?? '', focalX: image.focalX, focalY: image.focalY })),
    variants: row.variants.map(variant => ({ size: variant.size, color: variant.color, stock: variant.stock })),
  };
}

/**
 * The categories a product can be filed under — leaves only.
 *
 * A product's category is always a leaf, never a collection, so the picker must
 * not offer "Pre-Order" as though it were a category of its own.
 */
export async function listCategoryOptions(): Promise<CategoryOption[]> {
  const rows = await withDbRetry('list category options', () =>
    prisma.category.findMany({
      where: { parentId: { not: null } },
      orderBy: [{ parent: { position: 'asc' } }, { position: 'asc' }],
      select: { id: true, name: true, parent: { select: { name: true } } },
    })
  );

  return rows.map(row => ({
    id: row.id,
    name: row.name,
    collectionName: row.parent?.name ?? '',
  }));
}

/** Colours already in the catalogue, so the form can suggest rather than dictate. */
export async function listKnownColors(): Promise<string[]> {
  const rows = await withDbRetry('list known colours', () =>
    prisma.productVariant.findMany({ distinct: ['color'], select: { color: true }, orderBy: { color: 'asc' } })
  );
  return rows.map(row => row.color);
}
