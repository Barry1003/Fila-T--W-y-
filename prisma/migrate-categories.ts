/**
 * One-off migration: add "Bead & Stone Fila" category and rename "Kaftan"
 * to "Kaftan & Agbada".
 *
 * Run with: npx tsx prisma/migrate-categories.ts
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
  // ── 1. Add "Bead & Stone Fila" under Filà tó Wüyí ──

  const filaCollection = await prisma.category.findUnique({ where: { slug: 'fila-to-wuyi' } });

  if (filaCollection) {
    const existing = await prisma.category.findUnique({ where: { name: 'Bead & Stone Fila' } });
    if (!existing) {
      console.log('Creating "Bead & Stone Fila" category under Filà tó Wüyí');
      await prisma.category.create({
        data: {
          name: 'Bead & Stone Fila',
          slug: slugify('Bead & Stone Fila'),
          position: 2,
          parentId: filaCollection.id,
        },
      });
    } else {
      console.log('"Bead & Stone Fila" already exists');
    }
  } else {
    console.log('Filà tó Wüyí collection not found');
  }

  // ── 2. Rename "Kaftan" → "Kaftan & Agbada" ──

  const kaftan = await prisma.category.findUnique({ where: { name: 'Kaftan' } });
  if (kaftan) {
    console.log('Renaming "Kaftan" → "Kaftan & Agbada"');
    await prisma.category.update({
      where: { id: kaftan.id },
      data: {
        name: 'Kaftan & Agbada',
        slug: slugify('Kaftan & Agbada'),
      },
    });
  } else {
    console.log('"Kaftan" not found — may have already been renamed');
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
