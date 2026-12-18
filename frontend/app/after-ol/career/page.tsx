'use client';

import { Suspense } from 'react';
import { CareerGoalSelectionPage } from '@/components/after-ol/pages/CareerGoalSelectionPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <CareerGoalSelectionPage />
    </Suspense>
  );
}
