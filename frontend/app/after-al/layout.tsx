'use client';
import React from 'react';
import { StudentEligibilityProvider } from '@/context/StudentEligibilityContext';
import { SavedCoursesProvider } from '@/context/SavedCoursesContext';
import { AuthGuard } from '@/components/auth/AuthGuard';
export default function AfterAlLayoutWrapper({ children }: { children: React.ReactNode }) {
  return <AuthGuard><StudentEligibilityProvider><SavedCoursesProvider><React.Suspense fallback={null}>{children}</React.Suspense></SavedCoursesProvider></StudentEligibilityProvider></AuthGuard>;
}
