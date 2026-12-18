'use client';

import { useEffect, type ReactNode } from 'react';

export function PwaProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Leave installation to the browser and keep offline support in production.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((error: unknown) => console.warn('PathWise service worker registration failed', error));
    }
  }, []);

  return <>{children}</>;
}
