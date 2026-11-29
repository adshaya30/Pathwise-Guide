'use client';

import { Suspense } from 'react';
import { OtpVerificationPage } from '@/components/auth/OtpVerificationPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-main" />}>
      <OtpVerificationPage />
    </Suspense>
  );
}
