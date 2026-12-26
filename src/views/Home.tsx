'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from '@/lib/router';
import { C, DISPLAY, UI, label } from '../tokens';
import { slugify } from '@/lib/slug';
import type { HomeContent } from '@/server/content-schema';
import type { CatalogueProduct, CatalogueCollection } from '@/server/catalogue';
import HeroCarousel from '../components/HeroCarousel';
import { useCart } from '@/lib/cart';
import { ShieldIcon, BadgeIcon, GlobeIcon, ScissorsIcon, RulerIcon, DiamondIcon } from '../icons';

const craftsmanship = [
  { icon: <ScissorsIcon size={24} />, color: C.maroon, heading: 'Handmade',         body: 'Every piece is cut, sewn, and finished by hand. No factory shortcuts — each filà, gele, and kaftan carries the mark of the artisan who made it.' },
  { icon: <RulerIcon size={24} />, color: C.teal,   heading: 'Made to Order',    body: 'Many of our styles are crafted specifically for you after purchase. Your measurements, your colours, your occasion — made with intention.' },
  { icon: <DiamondIcon size={24} />, color: C.indigo, heading: 'Quality Materials', body: 'We source premium Aso-oke, velvet, and hand-dyed Adire. Materials are chosen for longevity — pieces meant to be kept, not discarded.' },
];

type Tile = { name: string; letter: string; imageUrl: string; href: string };

function CategoryCarousel({ tiles }: { tiles: Tile[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStartX = useRef(0);
  const n = tiles.length;

  const goto = useCallback((i: number) => {
    setActive(((i % n) + n) % n);
  }, [n]);

  useEffect(() => {
    if (paused || n < 2) return;
    timerRef.current = setInterval(() => setActive(prev => (prev + 1) % n), 3500);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused, n]);

  const offset = (i: number) => {
    let d = i - active;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };

  return (
    <section
      className="reveal"
      style={{ backgroundColor: C.charcoal, overflow: 'hidden' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div style={{ paddingTop: 'clamp(3rem, 6vw, 5rem)', paddingBottom: 'clamp(2rem, 4vw, 3rem)' }}>
        <div className="page-gutter" style={{ marginBottom: 'clamp(2rem, 4vw, 3rem)' }}>
          <div className="mb-3" style={{ ...label, color: C.gold, fontSize: '0.62rem', letterSpacing: '0.2em' }}>Browse the House</div>
          <h2 className="m-0" style={{ fontFamily: DISPLAY, fontSize: 'clamp(1.875rem, 3.2vw, 2.75rem)', fontWeight: 400, letterSpacing: '-0.022em', color: C.cream }}>
            Shop by Category
          </h2>
        </div>

        <div
          style={{ position: 'relative', height: 'clamp(260px, 46vw, 480px)', perspective: 1200 }}
          onTouchStart={e => { touchStartX.current = e.touches[0].clientX; setPaused(true); }}
          onTouchEnd={e => {
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(dx) > 40) goto(active + (dx < 0 ? 1 : -1));
            setPaused(false);
          }}
        >
          {tiles.map((tile, i) => {
            const d = offset(i);
            const abs = Math.abs(d);
            const isCurrent = d === 0;
            const visible = abs <= 3;
            if (!visible) return null;

            const tx = d * 38;
            const sc = isCurrent ? 1 : Math.max(0.55, 1 - abs * 0.15);
            const z = 100 - abs * 20;
            const op = isCurrent ? 1 : Math.max(0.25, 1 - abs * 0.3);

            return (
              <Link
                key={tile.name}
                to={tile.href}
                className="cat-card no-underline block"
                onClick={e => { if (!isCurrent) { e.preventDefault(); goto(i); } }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: 'clamp(180px, 38vw, 400px)',
                  aspectRatio: '3 / 4',
                  borderRadius: 10,
                  overflow: 'hidden',
                  cursor: isCurrent ? 'pointer' : 'default',
                  transform: `translate(-50%, -50%) translateX(${tx}%) scale(${sc})`,
                  zIndex: z,
                  opacity: op,
                  transition: 'transform 0.65s cubic-bezier(0.22,1,0.36,1), opacity 0.65s cubic-bezier(0.22,1,0.36,1), box-shadow 0.65s ease',
                  boxShadow: isCurrent
                    ? '0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(212,169,78,0.15)'
                    : '0 8px 30px rgba(0,0,0,0.3)',
                  willChange: 'transform, opacity',
                }}
              >
                <img
                  src={tile.imageUrl}
                  alt={tile.name}
                  loading={abs <= 1 ? 'eager' : 'lazy'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'linear-gradient(to top, rgba(43,35,32,0.85) 0%, rgba(43,35,32,0.1) 50%, rgba(43,35,32,0.25) 100%)',
                }} />
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  padding: 'clamp(1rem, 2vw, 1.5rem)',
                  display: 'flex', flexDirection: 'column', gap: '0.4rem',
                }}>
                  <span style={{ ...label, fontSize: '0.55rem', letterSpacing: '0.18em', color: C.gold, opacity: 0.8 }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span style={{
                    fontFamily: DISPLAY, fontWeight: 400, fontSize: 'clamp(1.2rem, 2.4vw, 1.75rem)',
                    letterSpacing: '-0.02em', color: C.cream, lineHeight: 1.2,
                  }}>
                    {tile.name}
                  </span>
                  {isCurrent && (
                    <span style={{
                      ...label, fontSize: '0.55rem', letterSpacing: '0.14em', color: C.gold,
                      marginTop: '0.25rem', opacity: 0.9,
                    }}>
                      Explore &rarr;
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Navigation dots */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 'clamp(1rem, 2vw, 1.5rem)' }}>
          {tiles.map((_, i) => (
            <button
              key={i}
              onClick={() => goto(i)}
              aria-label={`Go to ${tiles[i].name}`}
              className="cursor-pointer"
              style={{
                width: active === i ? 24 : 6, height: 6, borderRadius: 3,
                background: active === i ? C.gold : 'rgba(250,246,240,0.25)',
                border: 'none', padding: 0,
                transition: 'width 0.4s cubic-bezier(0.22,1,0.36,1), background 0.4s',
              }}
            />
          ))}
        </div>

        {/* Prev / Next arrows */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1rem' }}>
          <button
            onClick={() => goto(active - 1)}
            aria-label="Previous category"
            className="cursor-pointer"
            style={{
              width: 40, height: 40, borderRadius: '50%',
              border: `1px solid rgba(212,169,78,0.3)`, background: 'none',
              color: C.cream, fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            &#8249;
          </button>
          <button
            onClick={() => goto(active + 1)}
            aria-label="Next category"
            className="cursor-pointer"
            style={{
              width: 40, height: 40, borderRadius: '50%',
              border: `1px solid rgba(212,169,78,0.3)`, background: 'none',
              color: C.cream, fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            &#8250;
          </button>
        </div>
      </div>

      <style>{`
        .cat-card:hover img { transform: scale(1.04); transition: transform 0.6s ease; }
        @media (prefers-reduced-motion: reduce) {
          .cat-card { transition: none !important; }
        }
      `}</style>
    </section>
  );
}

function NewInGrid({ products, onAdd }: { products: CatalogueProduct[]; onAdd: (line: { productId: string; slug: string; title: string; size: string; color: string; unitPriceCents: number; imageUrl: string }) => void }) {
  const fmt = (num: number, prefix: string) => `${prefix}${num.toLocaleString()}`;

  return (
    <section className="reveal" style={{ paddingTop: 'clamp(3rem, 6vw, 5rem)', paddingBottom: 'clamp(3rem, 6vw, 4rem)' }}>
      <div className="page-gutter max-w-[1200px] mx-auto">
        <div className="flex items-baseline justify-between" style={{ marginBottom: 'clamp(2rem, 4vw, 3rem)' }}>
          <div>
            <div className="mb-3" style={{ ...label, color: C.maroon, fontSize: '0.62rem', letterSpacing: '0.2em' }}>Just Dropped</div>
            <h2 className="m-0" style={{ fontFamily: DISPLAY, fontSize: 'clamp(1.875rem, 3.2vw, 2.75rem)', fontWeight: 400, letterSpacing: '-0.022em', color: C.charcoal }}>New In.</h2>
          </div>
          <Link to="/shop" className="no-underline" style={{ ...label, color: C.maroon, fontSize: '0.65rem', letterSpacing: '0.14em', borderBottom: `1px solid ${C.maroon}`, paddingBottom: 2 }}>View All &rarr;</Link>
        </div>

        <div className="newin-grid">
          {products.map((p, i) => (
            <Link key={p.id} to={`/product/${p.slug}`} className="product-card no-underline block" style={{ color: C.charcoal }}>
              <div className="relative mb-4 overflow-hidden aspect-[3/4]" style={{ backgroundColor: '#ddd5c8' }}>
                <img
                  className="product-img w-full h-full object-cover block"
                  src={p.imageUrl} alt={p.title}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  style={{ objectPosition: p.imagePosition }}
                />
                {p.tag && (
                  <span className="absolute top-3 left-3 py-[3px] px-[8px]" style={{
                    backgroundColor: p.tag === 'NEW' ? C.maroon : p.tag === 'TRENDING' ? C.teal : C.charcoal,
                    color: C.cream, ...label, fontSize: '0.56rem', letterSpacing: '0.12em',
                  }}>
                    {p.tag}
                  </span>
                )}
                <div className="product-overlay">
                  <div className="product-overlay-btns">
                    <span className="flex-1 text-center py-[0.55rem]" style={{ border: '1px solid rgba(250,246,240,0.55)', color: C.cream, background: 'transparent', ...label, fontSize: '0.585rem', letterSpacing: '0.12em', backdropFilter: 'blur(4px)' }}>
                      View Details
                    </span>
                    {p.variants.length === 1 && p.variants[0].inStock && p.tag !== 'SOLD OUT' ? <button
                      onClick={e => {
                        e.preventDefault();
                        e.stopPropagation();
                        onAdd({
                          productId: p.id,
                          slug: p.slug,
                          title: p.title,
                          size: p.variants[0].size,
                          color: p.variants[0].color,
                          unitPriceCents: Math.round(p.priceCad * 100),
                          imageUrl: p.imageUrl,
                        });
                      }}
                      className="flex-1 cursor-pointer py-[0.55rem]"
                      style={{ border: 'none', color: C.charcoal, background: C.gold, ...label, fontSize: '0.585rem', letterSpacing: '0.12em' }}
                    >
                      Add to Cart
                    </button> : <span className="flex-1 text-center py-[0.55rem]" style={{ border: 'none', color: C.charcoal, background: C.gold, ...label, fontSize: '0.585rem', letterSpacing: '0.12em' }}>{p.tag === 'SOLD OUT' ? 'Sold Out' : 'Choose Options'}</span>}
                  </div>
                </div>
              </div>
              <div className="mb-2" style={{ fontFamily: UI, fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.4, color: C.charcoal }}>{p.title}</div>
              <div style={{ fontFamily: UI, fontSize: '1rem', fontWeight: 600, color: C.charcoal, lineHeight: 1 }}>{fmt(p.priceCad, 'CAD $')}</div>
            </Link>
          ))}
        </div>
      </div>

      <style>{`
        .newin-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: clamp(1rem, 2vw, 1.5rem);
        }
        @media (max-width: 900px) { .newin-grid { grid-template-columns: repeat(3, 1fr); } }
        @media (max-width: 560px) { .newin-grid { grid-template-columns: repeat(2, 1fr); } }
      `}</style>
    </section>
  );
}

export type HomeProps = {
  content: HomeContent;
  products: CatalogueProduct[];
  collections: CatalogueCollection[];
};

export default function Home({ content, products, collections }: HomeProps) {
  const { add } = useCart();
  const featuredProducts = products.filter(p => p.featured);
  const newIn = featuredProducts.length > 0
    ? featuredProducts.slice(0, 8)
    : products.slice(0, 8);

  // One tile per category that actually has stock, borrowing the first
  // product's photo. Derived from the products already loaded rather than
  // queried separately, and it cannot drift from the catalogue the way the old
  // hardcoded list did.
  const tiles = collections.flatMap(collection =>
    collection.categories.flatMap(name => {
      const first = products.find(p => p.category === name);
      return first ? [{ name, letter: name[0], imageUrl: first.imageUrl, href: `/collections/${collection.slug}#${name.replace(/\s+/g, '-').toLowerCase()}` }] : [];
    })
  );

  return (
    <>
      {/* ── HERO ── */}
      <HeroCarousel slides={content.hero.slides} intervalSeconds={content.hero.intervalSeconds} />

      {/* ── PROMO STRIP ── */}
      {content.promo.enabled && (
        <div className="flex items-center justify-center relative py-[0.8rem] px-10" style={{ backgroundColor: C.charcoal, color: C.cream }}>
          <p className="m-0 text-center" style={{ ...label, fontSize: '0.64rem', letterSpacing: '0.12em' }}>
            {content.promo.text}
          </p>
        </div>
      )}

      {/* ── TRUST SIGNALS ── */}
      <div className="reveal" style={{ borderTop: '1px solid rgba(43,35,32,0.09)', borderBottom: '1px solid rgba(43,35,32,0.09)', backgroundColor: C.cream }}>
        <div className="trust-row max-w-[960px] mx-auto py-11 page-gutter grid grid-cols-3 gap-8">
          {[
            { icon: <ShieldIcon />, lbl: 'Clear & Secure Checkout', href: '/escrow-protection' },
            { icon: <BadgeIcon />,  lbl: 'Quality Guaranteed' },
            { icon: <GlobeIcon />,  lbl: 'Worldwide Delivery' },
          ].map(({ icon, lbl, href }) => {
            const content = (
              <>
                <div style={{ color: C.teal, lineHeight: 0 }}>{icon}</div>
                <span className="text-center" style={{ ...label, fontSize: '0.63rem', color: C.charcoal }}>{lbl}</span>
              </>
            );
            return href ? (
              <Link key={lbl} to={href} className="flex flex-col items-center gap-3 no-underline cursor-pointer transition-opacity hover:opacity-75">
                {content}
              </Link>
            ) : (
              <div key={lbl} className="flex flex-col items-center gap-3">
                {content}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── SHOP BY CATEGORY ── */}
      {tiles.length > 0 && <CategoryCarousel tiles={tiles} />}

      {/* ── NEW IN ── */}
      {newIn.length > 0 && <NewInGrid products={newIn} onAdd={add} />}

      {/* ── OUR CRAFTSMANSHIP ── */}
      <section className="reveal" style={{ backgroundColor: C.charcoal }}>
        <div className="page-gutter max-w-[1200px] mx-auto" style={{ paddingTop: 'clamp(4rem, 8vw, 6rem)', paddingBottom: 'clamp(4rem, 8vw, 6rem)' }}>
          <div style={{ marginBottom: 'clamp(3rem, 5vw, 4rem)' }}>
            <div className="mb-3" style={{ ...label, color: C.gold, fontSize: '0.62rem', letterSpacing: '0.2em' }}>THE CRAFT</div>
            <h2 className="m-0" style={{ fontFamily: DISPLAY, fontSize: 'clamp(1.875rem, 3.2vw, 2.75rem)', fontWeight: 400, letterSpacing: '-0.022em', color: C.cream }}>
              Our Craftsmanship.
            </h2>
          </div>

          <div className="craft-cols">
            {craftsmanship.map((c, i) => (
              <div key={c.heading} className="craft-col">
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: c.color, color: C.cream, marginBottom: '1.25rem',
                }}>
                  {c.icon}
                </div>
                <div style={{ fontFamily: DISPLAY, fontSize: '1.2rem', fontWeight: 400, color: C.cream, letterSpacing: '-0.01em', marginBottom: '0.75rem' }}>
                  {c.heading}
                </div>
                <p className="m-0" style={{ fontFamily: UI, fontSize: '0.875rem', lineHeight: 1.8, color: 'rgba(250,246,240,0.55)' }}>
                  {c.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        <style>{`
          .craft-cols {
            display: grid; grid-template-columns: repeat(3, 1fr); gap: 0;
          }
          .craft-col {
            padding: 0 clamp(1.5rem, 3vw, 2.5rem);
            border-left: 1px solid rgba(250,246,240,0.1);
          }
          .craft-col:first-child { border-left: none; padding-left: 0; }
          .craft-col:last-child { padding-right: 0; }
          @media (max-width: 640px) {
            .craft-cols { grid-template-columns: 1fr; gap: clamp(2rem, 4vw, 2.5rem); }
            .craft-col { border-left: none; padding: 0; border-top: 1px solid rgba(250,246,240,0.1); padding-top: clamp(2rem, 4vw, 2.5rem); }
            .craft-col:first-child { border-top: none; padding-top: 0; }
          }
        `}</style>
      </section>

      {/* ── OUR STORY ── */}
      <section className="section-pad section-space max-w-[1440px] mx-auto py-20 page-gutter">
        <div className="story-grid grid grid-cols-2 gap-24 items-center">
          <div className="reveal-left relative aspect-[4/5] overflow-hidden" style={{ backgroundColor: '#c8beb5' }}>
            <img src={content.story.imageUrl} alt="" className="w-full h-full object-cover block" style={{ objectPosition: 'center 30%' }} />
            <div className="absolute inset-5 pointer-events-none" style={{ border: '1px solid rgba(212,169,78,0.35)' }} />
          </div>
          <div className="reveal-right">
            <div className="mb-7" style={{ ...label, color: C.gold, fontSize: '0.625rem', letterSpacing: '0.17em' }}>Our Story</div>
            <h2 className="mb-8" style={{ fontFamily: DISPLAY, fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.18, color: C.charcoal }}>
              {content.story.heading}
            </h2>
            {content.story.body.split('\n\n').map((para, i, all) => (
              <p key={i} style={{ fontFamily: UI, fontSize: '0.9375rem', lineHeight: 1.85, color: 'rgba(43,35,32,0.72)', marginBottom: i === all.length - 1 ? 0 : '1.375rem' }}>
                {para}
              </p>
            ))}
            <Link to="/about" className="shimmer-cta inline-block no-underline mt-6 py-3.5 px-8" style={{ backgroundColor: C.maroon, color: C.cream, ...label, fontSize: '0.65rem', letterSpacing: '0.14em' }}>
              Our Story
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
