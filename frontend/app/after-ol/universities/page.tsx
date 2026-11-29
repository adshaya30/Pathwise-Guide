'use client';

import { Suspense } from 'react';
import { AlUniversitiesPage } from '@/components/after-ol/pages/AlUniversitiesPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AlUniversitiesPage />
    </Suspense>
  );
}
