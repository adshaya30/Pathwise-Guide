'use client';

import { Suspense } from 'react';
import { SubjectInterestsPage } from '@/components/after-ol/pages/SubjectInterestsPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <SubjectInterestsPage />
    </Suspense>
  );
}
