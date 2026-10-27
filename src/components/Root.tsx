'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import type { CurrentUser } from '@/server/auth';
import type { CatalogueCollection } from '@/server/catalogue';
import { useLocation } from '@/lib/router';
import { C, UI } from '../tokens';
import { UserProvider } from '@/lib/user';
import Nav from './Nav';
import Footer from './Footer';
import CartToast from './CartToast';

function useScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const selector = '.reveal, .reveal-left, .reveal-right';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01 });

    const observe = () => {
      document.querySelectorAll<HTMLElement>(selector).forEach(el => {
        if (reducedMotion) el.classList.add('visible');
        else if (!el.classList.contains('visible')) observer.observe(el);
      });
    };

    observe();
    // Streamed route content can arrive after the pathname changes. Observe it
    // too, or sections can stay invisible and look like unexplained blank gaps.
    const mutations = new MutationObserver(observe);
    mutations.observe(document.querySelector('main') ?? document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);
}

export default function Root({ children, user, collections }: { children: ReactNode; user: CurrentUser | null; collections: CatalogueCollection[] }) {
  useScrollReveal();

  return (
    <UserProvider user={user}>
      <div className="overflow-x-hidden min-h-screen" style={{ backgroundColor: C.cream, color: C.charcoal, fontFamily: UI }}>
        <Nav user={user} collections={collections} />
        <main>
          {children}
        </main>
        <Footer />
        <CartToast />
      </div>
    </UserProvider>
  );
}
