'use client';

import { Suspense } from 'react';
import { CompareCoursesPage } from '@/components/after-al/pages/CompareCoursesPage';

export default function CompareRoute() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading course comparison...</div>}>
      <CompareCoursesPage />
    </Suspense>
  );
}
