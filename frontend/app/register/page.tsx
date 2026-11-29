'use client';

import { Suspense } from 'react';
import { RegisterPage } from '@/components/auth/RegisterPage';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg-main" />}>
      <RegisterPage />
    </Suspense>
  );
}
