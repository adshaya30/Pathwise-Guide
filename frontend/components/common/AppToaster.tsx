'use client';

import React from 'react';
import { Toaster as SonnerToaster } from 'sonner';

export interface AppToasterProps {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top-center' | 'bottom-center';
  duration?: number;
  richColors?: boolean;
  closeButton?: boolean;
}

export function AppToaster({
  position = 'top-right',
  duration = 4000,
  richColors = true,
  closeButton = true,
}: AppToasterProps) {
  return (
    <SonnerToaster
      position={position}
      duration={duration}
      richColors={richColors}
      closeButton={closeButton}
      expand={false}
      style={{
        zIndex: 99999,
      }}
      toastOptions={{
        className: 'font-sans text-sm shadow-lg rounded-xl border border-slate-200/80',
        duration,
      }}
    />
  );
}

export default AppToaster;
