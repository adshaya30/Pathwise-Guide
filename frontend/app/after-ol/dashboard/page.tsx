'use client';

import { Suspense } from 'react';
import { AfterOlDashboardPage } from '@/components/after-ol/pages/AfterOlDashboardPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AfterOlDashboardPage />
    </Suspense>
  );
}
