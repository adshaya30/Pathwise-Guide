'use client';

import type { FC } from 'react';

const shimmer = 'animate-pulse bg-slate-200/80 rounded-xl';

export const DashboardSkeleton: FC = () => {
  const statCards = Array.from({ length: 4 }, (_, i) => i);

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1b497d]/70 via-[#215a9a]/60 to-[#143c6b]/70 p-8 md:p-10">
        <div className="h-4 w-40 rounded-full bg-white/25 animate-pulse mb-4" />
        <div className="h-8 md:h-9 w-72 max-w-full rounded-xl bg-white/25 animate-pulse mb-3" />
        <div className="h-4 w-96 max-w-full rounded-full bg-white/20 animate-pulse mb-7" />
        <div className="flex flex-wrap gap-3">
          <div className="h-10 w-40 rounded-xl bg-white/25 animate-pulse" />
          <div className="h-10 w-48 rounded-xl bg-white/20 animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((i) => (
          <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div className={`${shimmer} h-3 w-24`} />
              <div className={`${shimmer} w-10 h-10 rounded-xl`} />
            </div>
            <div className={`${shimmer} h-8 w-20`} />
            <div className={`${shimmer} h-3 w-28`} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 md:p-7 border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className="space-y-2">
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

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center gap-3">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className={`${shimmer} h-5 w-40`} />
            </div>
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className={`${shimmer} h-10 w-full`} />
            ))}
          </div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 md:p-7 border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`${shimmer} w-11 h-11 rounded-xl`} />
              <div className={`${shimmer} h-5 w-44`} />
            </div>
            <div className={`${shimmer} h-4 w-20`} />
          </div>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`${shimmer} h-12 w-full`} />
          ))}
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 md:p-7 border border-slate-200/90 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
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

      <div className="bg-white rounded-2xl p-6 md:p-7 border border-slate-200/90 shadow-2xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`${shimmer} w-11 h-11 rounded-xl`} />
            <div className={`${shimmer} h-5 w-44`} />
          </div>
          <div className={`${shimmer} h-4 w-20`} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={`${shimmer} h-28 w-full rounded-2xl`} />
          ))}
        </div>
      </div>
    </div>
  );
};