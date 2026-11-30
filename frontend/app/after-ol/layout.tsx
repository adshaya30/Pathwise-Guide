'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { SavedCoursesProvider } from '@/context/SavedCoursesContext';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function AfterOlLayoutWrapper({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <SavedCoursesProvider>
        <AuthGuard>
          <React.Suspense fallback={null}>
            {children}
          </React.Suspense>
        </AuthGuard>
      </SavedCoursesProvider>
    </AuthProvider>
  );
}
