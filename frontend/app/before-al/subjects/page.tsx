'use client';

import { Suspense } from 'react';
import { AlSubjectSelectionPage } from '@/components/after-ol/pages/AlSubjectSelectionPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AlSubjectSelectionPage />
    </Suspense>
  );
}
