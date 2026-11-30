'use client';

import { Suspense } from 'react';
import { AfterOlAiPage } from '@/components/after-ol/pages/AfterOlAiPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <AfterOlAiPage />
    </Suspense>
  );
}
