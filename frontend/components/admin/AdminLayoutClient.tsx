'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { AuthGuard } from '@/components/auth/AuthGuard';

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AuthGuard adminOnly>
        {children}
      </AuthGuard>
    </AuthProvider>
  );
}
