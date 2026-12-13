'use client';

import React from 'react';
import { SavedCoursesProvider } from '@/context/SavedCoursesContext';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function AfterOlLayoutWrapper({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <SavedCoursesProvider>
          <React.Suspense fallback={null}>
            {children}
          </React.Suspense>
        </SavedCoursesProvider>
    </AuthGuard>
  );
}
