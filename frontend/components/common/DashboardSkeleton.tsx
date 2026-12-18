'use client';

import type { FC } from 'react';
import { RooLoader } from './RooLoader';

const shimmer = 'motion-safe:animate-pulse bg-(--pine)/10 rounded-xl max-w-full';

export const DashboardSkeleton: FC = () => {
  const statCards = Array.from({ length: 4 }, (_, i) => i);

  return (
    <div className="pw-dashboard-loading space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="pw-campus">
        <RooLoader label="Loading dashboard…" />
      </div>

      <div className="pw-dashboard-stats grid grid-cols-1 gap-5">
        {statCards.map((i) => (
          <div key={i} className="bg-[#fffaf0] rounded-2xl p-6 border border-(--line) shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className={`${shimmer} h-3 w-24`} />
              <div className={`${shimmer} w-10 h-10 rounded-xl`} />
            </div>
            <div className={`${shimmer} h-8 w-20`} />
            <div className={`${shimmer} h-3 w-28`} />
          </div>
        ))}
      </div>

      <div className="pw-dashboard-row">
        <div className="min-w-0 bg-[#fffaf0] rounded-2xl p-6 md:p-7 border border-(--line) shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className="space-y-2 min-w-0">
                <div className={`${shimmer} h-4 w-32`} />
                <div className={`${shimmer} h-3 w-24`} />
              </div>
            </div>
            <div className={`${shimmer} h-8 w-24 rounded-xl`} />
          </div>
          <div className={`${shimmer} h-6 w-52`} />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center justify-between py-3">
              <div className={`${shimmer} h-4 w-40`} />
              <div className={`${shimmer} h-7 w-7 rounded-lg`} />
            </div>
          ))}
          <div className={`${shimmer} h-4 w-full`} />
        </div>

        <div className="grid min-w-0 gap-5">
          <div className="bg-[#fffaf0] rounded-2xl p-6 border border-(--line) shadow-2xs space-y-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className={`${shimmer} h-5 w-40`} />
            </div>
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className={`${shimmer} h-10 w-full`} />
            ))}
          </div>
          <div className="bg-[#fffaf0] rounded-2xl p-6 border border-(--line) shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className={`${shimmer} h-5 w-36`} />
              <div className={`${shimmer} h-3 w-14`} />
            </div>
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className={`${shimmer} h-10 w-full`} />
            ))}
          </div>
        </div>
      </div>

      <div className="pw-dashboard-row">
        <div className="min-w-0 bg-[#fffaf0] rounded-2xl p-6 md:p-7 border border-(--line) shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className={`${shimmer} h-5 w-44`} />
            </div>
            <div className={`${shimmer} h-4 w-20`} />
          </div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`${shimmer} h-12 w-full`} />
          ))}
        </div>
        <div className="min-w-0 bg-[#fffaf0] rounded-2xl p-6 md:p-7 border border-(--line) shadow-2xs space-y-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`${shimmer} w-11 h-11 rounded-xl`} />
            <div className={`${shimmer} h-5 w-40`} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className={`${shimmer} h-14 w-full`} />
            <div className={`${shimmer} h-14 w-full`} />
          </div>
          <div className={`${shimmer} h-10 w-full`} />
        </div>
      </div>

      <div className="pw-dashboard-universities bg-[#fffaf0] rounded-2xl p-6 md:p-7 border border-(--line) shadow-2xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`${shimmer} w-11 h-11 rounded-xl`} />
            <div className={`${shimmer} h-5 w-44`} />
          </div>
          <div className={`${shimmer} h-4 w-20`} />
        </div>
        <div className="pw-university-grid grid gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`${shimmer} h-28 w-full rounded-2xl`} />
          ))}
        </div>
      </div>
    </div>
  );
};