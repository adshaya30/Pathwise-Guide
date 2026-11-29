'use client';

import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider } from '@/context/AuthContext';
import { StudentEligibilityProvider } from '@/context/StudentEligibilityContext';
import { SavedCoursesProvider } from '@/context/SavedCoursesContext';
import { AuthGuard } from '@/components/auth/AuthGuard';

export default function AfterAlLayoutWrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StudentEligibilityProvider>
          <SavedCoursesProvider>
            <AuthGuard>
              <React.Suspense fallback={null}>
                {children}
              </React.Suspense>
            </AuthGuard>
          </SavedCoursesProvider>
        </StudentEligibilityProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
