'use client';

import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const s = status ? status.toUpperCase() : 'UNKNOWN';

  let bg = '#F1F5F9';
  let color = '#475569';
  let border = '#CBD5E1';
  let dotColor = '#64748B';

  if (s === 'COMPLETED' || s === 'APPROVED' || s === 'ACTIVE' || s === 'VERIFIED') {
    bg = '#DCFCE7';
    color = '#166534';
    border = '#16A34A33';
    dotColor = '#16A34A';
  } else if (s === 'PROCESSING' || s === 'PROCESSED') {
    bg = '#EFF6FF';
    color = '#1D4ED8';
    border = '#93C5FD';
    dotColor = '#2563EB';
  } else if (s === 'PENDING' || s === 'QUEUED' || s === 'UPLOADED') {
    bg = '#FEF9C3';
    color = '#854D0E';
    border = '#EAB30844';
    dotColor = '#EAB308';
  } else if (s === 'FAILED' || s === 'REJECTED' || s === 'CANCELLED') {
    bg = '#FEE2E2';
    color = '#991B1B';
    border = '#DC262633';
    dotColor = '#DC2626';
  }

  const paddingClass = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <span
      style={{
        backgroundColor: bg,
        color: color,
        borderColor: border,
      }}
      className={`inline-flex items-center gap-1.5 rounded-full font-bold border shadow-2xs whitespace-nowrap tracking-wide ${paddingClass}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: dotColor }}
      />
      <span>{s}</span>
    </span>
  );
};
