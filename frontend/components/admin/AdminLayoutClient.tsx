'use client';

import React from 'react';
import { AuthGuard } from '@/components/auth/AuthGuard';

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  return (
      <AuthGuard adminOnly>
        {children}
      </AuthGuard>
  );
}
