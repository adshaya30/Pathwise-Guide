'use client';

import { Suspense } from 'react';
import { DiscoverInterestsPage } from '@/components/after-ol/pages/DiscoverInterestsPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <DiscoverInterestsPage />
    </Suspense>
  );
}
