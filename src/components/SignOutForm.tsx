'use client';

import type { ReactNode } from 'react';
import { authClient } from '@/lib/auth/client';
import { useNavigate } from '@/lib/router';

/**
 * Signs the visitor out through the Neon Auth client, then navigates home.
 */
export default function SignOutForm({ children, className }: { children: ReactNode; className?: string }) {
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await authClient.signOut().catch(() => {});
    navigate('/');
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      {children}
    </form>
  );
}
