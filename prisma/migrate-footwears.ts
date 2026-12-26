/**
 * One-off migration: replace the "Gele & Ipele" collection with "Footwears"
 * and update the homepage hero slides.
 *
 * Run with: npx tsx prisma/migrate-footwears.ts
 */

import 'dotenv/config';
import { neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import ws from 'ws';
import { PrismaClient } from '../src/generated/prisma';
import { slugify } from '../src/lib/slug';

neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL not set');

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

async function main() {
  // ── 1. Rename "Gele & Ipele" collection → "Footwears" ──

  const geleCollection = await prisma.category.findUnique({ where: { slug: 'gele-ipele' } });

  if (geleCollection) {
    console.log('Renaming "Gele & Ipele" collection → "Footwears"');
    await prisma.category.update({
      where: { id: geleCollection.id },
      data: {
        name: 'Footwears',
        slug: 'footwears',
        tagline: 'Pam slippers & half shoes',
        blurb: 'Comfort that carries you all day. Handcrafted pam slippers and half shoes designed with premium materials and traditional craftsmanship.',
      },
    });

    // Remove Gele and Ipele child categories from this collection
    // (they can stay in the DB but un-parented, or moved elsewhere)
    const geleChild = await prisma.category.findUnique({ where: { name: 'Gele' } });
    const ipeleChild = await prisma.category.findUnique({ where: { name: 'Ipele' } });

    if (geleChild) {
      console.log('  Detaching "Gele" from Footwears collection');
      await prisma.category.update({ where: { id: geleChild.id }, data: { parentId: null } });
    }
    if (ipeleChild) {
      console.log('  Detaching "Ipele" from Footwears collection');
      await prisma.category.update({ where: { id: ipeleChild.id }, data: { parentId: null } });
    }

    // Move "Pam Slippers" and "Shoes" from Pre-Order to Footwears
    const pamSlippers = await prisma.category.findUnique({ where: { name: 'Pam Slippers' } });
    const shoes = await prisma.category.findUnique({ where: { name: 'Shoes' } });

    if (pamSlippers) {
      console.log('  Moving "Pam Slippers" → Footwears');
      await prisma.category.update({ where: { id: pamSlippers.id }, data: { parentId: geleCollection.id, position: 0 } });
    }
    if (shoes) {
      console.log('  Moving "Shoes" → Footwears');
      await prisma.category.update({ where: { id: shoes.id }, data: { parentId: geleCollection.id, position: 2 } });
    }

    // Create "Half Shoes" category under Footwears if it doesn't exist
    const halfShoes = await prisma.category.findUnique({ where: { name: 'Half Shoes' } });
    if (!halfShoes) {
      console.log('  Creating "Half Shoes" category under Footwears');
      await prisma.category.create({
        data: { name: 'Half Shoes', slug: slugify('Half Shoes'), position: 1, parentId: geleCollection.id },
      });
    } else {
      console.log('  Moving existing "Half Shoes" → Footwears');
      await prisma.category.update({ where: { id: halfShoes.id }, data: { parentId: geleCollection.id, position: 1 } });
    }
  } else {
    console.log('"Gele & Ipele" collection not found — may have already been migrated');
  }

  // ── 2. Update homepage hero slides ──

  const homeContent = await prisma.pageContent.findUnique({ where: { slug: 'home' } });

  if (homeContent) {
    const content = homeContent.content as Record<string, any>;
    const hero = content.hero as { slides: Array<Record<string, any>>; intervalSeconds: number } | undefined;

    if (hero?.slides) {
      let changed = false;

      for (const slide of hero.slides) {
        // Update "Shop Filà" → "Shop Products" pointing to /shop
        if (slide.ctaLabel === 'Shop Filà' || slide.ctaHref === '/collections/fila-to-wuyi') {
          slide.ctaLabel = 'Shop Products';
          slide.ctaHref = '/shop';
          changed = true;
          console.log('Updated Fila hero slide → "Shop Products" → /shop');
        }

        // Update Gele & Ipele slide → Footwear
        if (
          slide.id === 'gele' ||
          slide.eyebrow === 'Gele & Ipele' ||
          slide.ctaHref === '/collections/gele-ipele'
        ) {
          slide.id = 'footwear';
          slide.eyebrow = 'Footwears';
          slide.headline = 'Comfort that carries\nyou all day.';
          slide.ctaLabel = 'Shop Footwear';
          slide.ctaHref = '/collections/footwears';
          slide.imageUrl = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1800&h=1100&fit=crop&auto=format';
          slide.objectPosition = 'center 40%';
          changed = true;
          console.log('Updated Gele hero slide → Footwear');
        }
      }

      if (changed) {
        await prisma.pageContent.update({
          where: { slug: 'home' },
          data: { content: { ...content, hero } as any },
        });
        console.log('Saved updated homepage content');
      } else {
        console.log('No matching hero slides found to update');
      }
    }
  } else {
    console.log('No homepage content row — defaults will be used');
  }

  // ── 3. Update Pre-Order blurb ──

  const preOrder = await prisma.category.findUnique({ where: { slug: 'pre-order' } });
  if (preOrder) {
    console.log('Updating Pre-Order blurb');
    await prisma.category.update({
      where: { id: preOrder.id },
      data: {
        blurb: 'Kaftans, roundnecks and trousers cut to your measurements. Allow five to seven working days before dispatch.',
      },
    });
  }

  console.log('\nDone!');
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 5, delayMs = 3000): Promise<T> {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === attempts) throw e;
      console.log(`Attempt ${i} failed (Neon cold start?), retrying in ${delayMs / 1000}s...`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
  throw new Error('unreachable');
}

withRetry(main)
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
