'use client';

import { Suspense } from 'react';
import { AfterOlStartingPointPage } from '@/components/after-ol/pages/AfterOlStartingPointPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FBFBF9]" />}>
      <AfterOlStartingPointPage />
    </Suspense>
  );
}
