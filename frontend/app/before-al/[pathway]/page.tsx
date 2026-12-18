'use client';

import { Suspense } from 'react';
import { AfterOlPathwayDetailPage } from '@/components/after-ol/pages/AfterOlPathwayDetailPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FBFBF9]" />}>
      <AfterOlPathwayDetailPage />
    </Suspense>
  );
}
