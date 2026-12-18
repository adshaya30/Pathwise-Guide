'use client';

import { Suspense } from 'react';
import { AfterOlSectionPage } from '@/components/after-ol/pages/AfterOlSectionPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AfterOlSectionPage />
    </Suspense>
  );
}
