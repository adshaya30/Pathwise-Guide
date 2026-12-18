'use client';

import { Suspense } from 'react';
import { AlStudyOptionsPage } from '@/components/after-ol/pages/AlStudyOptionsPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-(--paper)" />}>
      <AlStudyOptionsPage />
    </Suspense>
  );
}
