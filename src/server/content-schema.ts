import { z } from 'zod';

/**
 * The shape of each page's editable content, plus the defaults the site falls
 * back to. Defaults live here rather than in the database so a fresh install,
 * a missing row or a row that fails validation all still render a complete
 * page — the console edits copy, it does not own whether the page works.
 *
 * Adding a field means extending the schema and the console form. No migration:
 * PageContent.content is a JSON column.
 */

/** One frame of the homepage hero carousel. */
export const heroSlideSchema = z.object({
  /** Stable across reorders, so React keys and edits stay attached. */
  id: z.string().min(1).max(40),
  eyebrow: z.string().max(120),
  headline: z.string().max(200),
  ctaLabel: z.string().max(40),
  ctaHref: z.string().max(200),
  /** An absolute URL (Appwrite/Unsplash) or a root-relative path to a file in
   *  /public (e.g. "/hero-fila-jump.jpg"). */
  imageUrl: z
    .string()
    .min(1)
    .max(500)
    .refine(v => /^https?:\/\//.test(v) || v.startsWith('/'), {
      message: 'Must be an absolute URL or a root-relative path (starting with /).',
    }),
  /** Optional CSS object-position for framing (e.g. "center 40%"); falls back to
   *  the stylesheet default when omitted. */
  objectPosition: z.string().max(40).optional(),
  /** How the image fills its hero image area. "contain" shows the full image. */
  objectFit: z.enum(['cover', 'contain']).optional(),
});

export type HeroSlide = z.infer<typeof heroSlideSchema>;

export const homeContentSchema = z.object({
  hero: z.object({
    slides: z.array(heroSlideSchema).min(1).max(8),
    /** Seconds each slide holds before advancing. */
    intervalSeconds: z.number().int().min(3).max(30),
  }),
  story: z.object({
    heading: z.string().max(200),
    /** Prose: paragraphs are split on blank lines when rendered. */
    body: z.string().max(4000),
    /** Absolute URL or a root-relative path to a file in /public. */
    imageUrl: z
      .string()
      .min(1)
      .max(500)
      .refine(v => /^https?:\/\//.test(v) || v.startsWith('/'), {
        message: 'Must be an absolute URL or a root-relative path (starting with /).',
      }),
  }),
  promo: z.object({
    enabled: z.boolean(),
    text: z.string().max(240),
  }),
});

export type HomeContent = z.infer<typeof homeContentSchema>;

export const HOME_DEFAULTS: HomeContent = {
  hero: {
    intervalSeconds: 7,
    slides: [
      {
        id: 'hero-jump',
        eyebrow: 'Filà tó Wüyí',
        headline: 'Wear the craft.\nCarry the story.',
        ctaLabel: 'Shop Products',
        ctaHref: '/shop',
        imageUrl: '/hero-fila-jump.jpg',
        objectFit: 'cover',
        objectPosition: 'center 32%',
      },
      {
        id: 'hero-craft',
        eyebrow: 'The cap line',
        headline: 'Yoruba headwear,\nshaped by hand.',
        ctaLabel: 'Explore the collection',
        ctaHref: '/collections/fila-to-wuyi',
        imageUrl: '/hero-fila-artisan.jpg',
        objectPosition: '52% center',
      },
      {
        id: 'footwear',
        eyebrow: 'Footwears',
        headline: 'Comfort that carries\nyou all day.',
        ctaLabel: 'Shop Footwear',
        ctaHref: '/collections/footwears',
        imageUrl: 'https://images.unsplash.com/photo-1646133512747-babfd708d662?w=1800&h=1100&fit=crop&auto=format',
        objectPosition: 'center 40%',
      },
    ],
  },
  story: {
    heading: 'Yoruba craft, made for the world.',
    body:
      'AdeClassics was born from a simple conviction: the artistry woven into every Yoruba filà, gele, and kaftan deserves a stage as global as the culture it carries. We are an international e-commerce store bringing premium handcrafted Yoruba traditional wear from our home in Canada to customers across the country, the UK, the US, and beyond.\n\n' +
      'Every piece is handpicked by our team. When you buy here, you are participating in the preservation of a living tradition.',
    imageUrl: '/story-olumo.jpg',
  },
  promo: {
    enabled: false,
    text: '',
  },
};

const proseSectionSchema = z.object({
  eyebrow: z.string().max(80),
  heading: z.string().max(200),
  /** Paragraphs are split on blank lines when rendered. */
  body: z.string().max(4000),
  imageUrl: z.string().url(),
});

export const aboutContentSchema = z.object({
  hero: z.object({
    eyebrow: z.string().max(80),
    heading: z.string().max(240),
    imageUrl: z.string().url(),
  }),
  origin: proseSectionSchema,
  craft: proseSectionSchema,
  values: z
    .array(z.object({ title: z.string().max(80), body: z.string().max(600) }))
    .max(6),
  quote: z.object({
    text: z.string().max(600),
    attribution: z.string().max(120),
  }),
});

export type AboutContent = z.infer<typeof aboutContentSchema>;

// Shipping is configuration, not presentation copy.  Store it in the same
// validated content record so the console, storefront and order action all
// read one owner-controlled source.
const shippingRegionSchema = z.object({
  id: z.enum(['canada-us', 'uk', 'nigeria', 'rest-of-world']),
  name: z.string().min(1).max(100),
  standard: z.string().max(100),
  express: z.string().max(100),
  costCadCents: z.number().int().min(0).max(100000),
  costNgn: z.string().max(40),
});

export const shippingContentSchema = z.object({
  freeShippingThresholdCents: z.number().int().min(0).max(1000000),
  regions: z.array(shippingRegionSchema).min(1).max(20),
});

export type ShippingContent = z.infer<typeof shippingContentSchema>;

export const SHIPPING_DEFAULTS: ShippingContent = {
  freeShippingThresholdCents: 25000,
  regions: [
    { id: 'uk', name: 'United Kingdom', standard: '3–5 business days', express: 'Next day', costCadCents: 1202, costNgn: '' },
    { id: 'canada-us', name: 'Canada / United States', standard: '7–10 business days', express: '3–5 days', costCadCents: 2064, costNgn: '' },
    { id: 'nigeria', name: 'Nigeria', standard: '2–4 business days', express: 'Same day (Lagos)', costCadCents: 0, costNgn: '' },
    { id: 'rest-of-world', name: 'Other / Rest of World', standard: '10–21 business days', express: '', costCadCents: 3096, costNgn: '' },
  ],
};

export const ABOUT_DEFAULTS: AboutContent = {
  hero: {
    eyebrow: 'Our Story',
    heading: 'Bringing Yoruba craftsmanship to the world, one piece at a time',
    imageUrl: 'https://images.unsplash.com/photo-1665646155658-bdcd66e854db?w=1800&h=1000&fit=crop&auto=format',
  },
  origin: {
    eyebrow: 'Where We Began',
    heading: 'Born from a love of tradition and a gap in the market',
    body:
      'AdeClassics was founded by Adunola Okonkwo in 2024, born from a simple frustration: finding authentic Yoruba headwear outside Nigeria was nearly impossible. Its cap line, Filà tó Wüyí — literally "the cap that suits you" in Yoruba — remains the house\'s signature.\n\n' +
      'What began in Lagos quickly crossed the Atlantic. Adunola brought the business to Manitoba, Canada — first setting up in the province before establishing a permanent home in Winnipeg. From there, AdeClassics connected directly with artisan workshops across Nigeria.\n\n' +
      'In just two years, word spread. Customers across 10+ countries, a growing community that stretches from Winnipeg to Lagos and beyond. The principle remains the same: every piece must be something you would keep.',
    imageUrl: 'https://images.unsplash.com/photo-1647379380116-4af77a8632b0?w=900&h=1100&fit=crop&auto=format',
  },
  craft: {
    eyebrow: 'How We Work',
    heading: 'Craft takes time. We do not rush it.',
    body:
      'Every AdeClassics piece passes through multiple hands before it reaches you. The Aso-Oke is woven on narrow-strip looms by artisans who have spent decades mastering the geometry of the patterns. The Gele fabric is starched by hand, tested for stiffness, and cut to precise lengths.\n\n' +
      'Caps are shaped on wooden blocks — the same type of block Yoruba cap-makers have used for at least two hundred years. Embroidery is applied with needle and thread, never machine-stitched. Each completed piece is inspected by eye; we have no sensor more precise than a craftsperson who cares.\n\n' +
      'We visit every workshop we source from. We know the names of the people who make your orders.',
    imageUrl: 'https://images.unsplash.com/photo-1542727284-f84ef8478587?w=900&h=1100&fit=crop&auto=format',
  },
  values: [
    { title: 'Authentic Craft', body: 'Every piece is sourced from master craftspeople in West Africa, woven and shaped using techniques passed down through generations.' },
    { title: 'Made to Last', body: 'We source only the finest Aso-Oke, George lace, and Adire. An AdeClassics piece is meant to outlast the occasion — and be worn again.' },
    { title: 'Worn Worldwide', body: 'From Toronto to Vancouver to London, we ship to over forty countries — because heritage should not stop at a border.' },
  ],
  quote: {
    text: 'I wanted to build a business where a grandmother in Ibadan and her grandchild in Toronto could both feel seen — where the craft is never watered down for the export market.',
    attribution: 'Adunola Okonkwo, Founder',
  },
};

export const catalogueSettingsSchema = z.object({
  newDaysThreshold: z.number().int().min(1).max(365),
});

export type CatalogueSettings = z.infer<typeof catalogueSettingsSchema>;

export const CATALOGUE_SETTINGS_DEFAULTS: CatalogueSettings = {
  newDaysThreshold: 30,
};

/** One slide in the shop-page promo carousel. */
export const shopPromoSlideSchema = z.object({
  id: z.string().min(1).max(40),
  badge: z.string().max(40),
  text: z.string().max(200),
  subtext: z.string().max(400),
  ctaLabel: z.string().max(40),
  ctaHref: z.string().max(200),
  imageUrl: z
    .string()
    .min(1)
    .max(500)
    .refine(v => /^https?:\/\//.test(v) || v.startsWith('/'), {
      message: 'Must be an absolute URL or a root-relative path (starting with /).',
    }),
  productTitle: z.string().max(120),
  productPriceCad: z.number().min(0).max(999999).optional(),
});

export type ShopPromoSlide = z.infer<typeof shopPromoSlideSchema>;

export const shopContentSchema = z.object({
  promos: z.array(shopPromoSlideSchema).min(0).max(8),
});

export type ShopContent = z.infer<typeof shopContentSchema>;

export const SHOP_DEFAULTS: ShopContent = {
  promos: [
    {
      id: 'promo-welcome',
      badge: '10% off first order',
      text: 'Your first cap, on us — almost',
      subtext: 'New here? Code WELCOME10 takes 10% off anything in the collection.',
      ctaLabel: 'Shop now',
      ctaHref: '/shop',
      imageUrl: 'https://images.unsplash.com/photo-1763823133159-c6f8ec380e33?w=1800&h=1100&fit=crop&auto=format',
      productTitle: '',
    },
    {
      id: 'promo-freeship',
      badge: 'Free shipping',
      text: 'Made to order, delivered free',
      subtext: 'Orders over CAD $258 ship free worldwide with code FREESHIP25.',
      ctaLabel: 'Shop Kaftans',
      ctaHref: '/collections/pre-order',
      imageUrl: 'https://images.unsplash.com/photo-1661332306744-70f9ed1a7f40?w=1800&h=1100&fit=crop&auto=format',
      productTitle: '',
    },
  ],
};

/** Every page the console can edit, with its schema and fallback. */
export const PAGE_SCHEMAS = {
  home: { schema: homeContentSchema, defaults: HOME_DEFAULTS },
  about: { schema: aboutContentSchema, defaults: ABOUT_DEFAULTS },
  shipping: { schema: shippingContentSchema, defaults: SHIPPING_DEFAULTS },
  catalogue: { schema: catalogueSettingsSchema, defaults: CATALOGUE_SETTINGS_DEFAULTS },
  shop: { schema: shopContentSchema, defaults: SHOP_DEFAULTS },
} as const;

export type PageSlug = keyof typeof PAGE_SCHEMAS;
