'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AfterAlIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/after-al/results');
  }, [router]);

  return null;
}
