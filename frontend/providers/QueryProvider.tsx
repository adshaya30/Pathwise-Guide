'use client';

import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { restoreLanguage } from '@/i18n';

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  // Hydrate in the server language, then restore the browser choice before paint.
  React.useLayoutEffect(() => { restoreLanguage(); }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>{children}</ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
