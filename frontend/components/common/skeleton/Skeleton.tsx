'use client';

import type { FC, HTMLAttributes } from 'react';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
  circle?: boolean;
}

/**
 * Base primitive skeleton component with consistent Pathwise animation and color.
 */
export const Skeleton: FC<SkeletonProps> = ({ className = '', circle = false, ...props }) => {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-slate-200/80 ${circle ? 'rounded-full' : 'rounded-xl'} ${className}`}
      {...props}
    />
  );
};

export interface TableSkeletonProps {
  columns: number;
  rows?: number;
  columnWidths?: string[];
  className?: string;
}

/**
 * Renders table body skeleton rows that match real table structures.
 */
export const TableSkeletonRows: FC<TableSkeletonProps> = ({
  columns,
  rows = 5,
  columnWidths,
}) => {
  return (
    <>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <tr key={rowIndex} className="border-b border-slate-100 animate-pulse">
          {Array.from({ length: columns }, (_, colIndex) => {
            const width = columnWidths?.[colIndex] ?? (colIndex === 0 ? 'w-24' : colIndex === 1 ? 'w-48' : 'w-28');
            return (
              <td key={colIndex} className="px-4 py-3.5">
                <div className={`h-4 ${width} max-w-full rounded bg-slate-200/80`} />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
};

/**
 * Standalone table skeleton container including headers and body rows.
 */
export const TableSkeleton: FC<TableSkeletonProps & { headerTitles?: string[] }> = ({
  columns,
  rows = 6,
  columnWidths,
  headerTitles,
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table data"
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500 border-b border-slate-200">
            <tr>
              {Array.from({ length: columns }, (_, i) => (
                <th key={i} className="px-4 py-3">
                  {headerTitles?.[i] ? (
                    headerTitles[i]
                  ) : (
                    <div className="h-3 w-20 rounded bg-slate-200 animate-pulse" />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <TableSkeletonRows columns={columns} rows={rows} columnWidths={columnWidths} />
          </tbody>
        </table>
      </div>
    </div>
  );
};

export interface CardSkeletonProps {
  className?: string;
  lines?: number;
}

/**
 * Card skeleton matching Pathwise cards (rounded-2xl, border-slate-200, shadow-xs).
 */
export const CardSkeleton: FC<CardSkeletonProps> = ({ className = '', lines = 3 }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading content"
      className={`bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-xs space-y-4 animate-pulse ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-40 rounded-lg bg-slate-200/80" />
        <div className="h-6 w-16 rounded-full bg-slate-200/70" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className={`h-3.5 rounded bg-slate-200/70 ${
              i === lines - 1 ? 'w-3/5' : i === 0 ? 'w-full' : 'w-4/5'
            }`}
          />
        ))}
      </div>
      <div className="pt-2 flex items-center justify-between border-t border-slate-100">
        <div className="h-3 w-24 rounded bg-slate-200/60" />
        <div className="h-8 w-20 rounded-xl bg-slate-200/80" />
      </div>
    </div>
  );
};

/**
 * Form skeleton matching Pathwise forms (grid of inputs, textareas, action buttons).
 */
export const FormSkeleton: FC<{ fields?: number; className?: string }> = ({
  fields = 4,
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading form"
      className={`bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 md:p-8 space-y-6 animate-pulse ${className}`}
    >
      <div className="space-y-2">
        <div className="h-6 w-48 rounded-lg bg-slate-200/90" />
        <div className="h-4 w-72 rounded bg-slate-200/70" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-slate-200/80" />
            <div className="h-10 w-full rounded-xl bg-slate-100 border border-slate-200/60" />
          </div>
        ))}
      </div>

      <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
        <div className="h-10 w-24 rounded-xl bg-slate-100" />
        <div className="h-10 w-32 rounded-xl bg-blue-600/30" />
      </div>
    </div>
  );
};

/**
 * Detail view skeleton with banner header and information grid.
 */
export const DetailSkeleton: FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading details"
      className={`space-y-6 animate-pulse ${className}`}
    >
      <div className="rounded-3xl bg-slate-200/80 p-8 space-y-3">
        <div className="h-4 w-32 rounded bg-slate-300/80" />
        <div className="h-8 w-64 rounded-xl bg-slate-300/90" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-300/70" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200/90" />
          <div className="space-y-2">
            <div className="h-3.5 w-full rounded bg-slate-200/70" />
            <div className="h-3.5 w-4/5 rounded bg-slate-200/70" />
            <div className="h-3.5 w-3/4 rounded bg-slate-200/70" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="h-5 w-32 rounded bg-slate-200/90" />
          <div className="space-y-3">
            <div className="h-4 w-full rounded bg-slate-200/60" />
            <div className="h-4 w-full rounded bg-slate-200/60" />
            <div className="h-4 w-2/3 rounded bg-slate-200/60" />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * List skeleton with avatar/icon, heading, subtitle, and right-side metadata/badge.
 */
export const ListSkeleton: FC<{ items?: number; className?: string }> = ({
  items = 5,
  className = '',
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading list"
      className={`divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden ${className}`}
    >
      {Array.from({ length: items }, (_, i) => (
        <div key={i} className="flex items-center justify-between p-4 gap-4 animate-pulse">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-200/80 shrink-0" />
            <div className="space-y-1.5 min-w-0">
              <div className="h-4 w-44 rounded bg-slate-200/90" />
              <div className="h-3 w-32 rounded bg-slate-200/60" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-6 w-16 rounded-full bg-slate-200/70" />
            <div className="h-8 w-8 rounded-lg bg-slate-200/80" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Full page skeleton with header toolbar and content area.
 */
export const PageSkeleton: FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading page"
      className={`space-y-5 animate-pulse ${className}`}
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200">
        <div className="h-10 w-full sm:w-80 rounded-xl bg-slate-200/80" />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-xl bg-slate-200/70" />
          <div className="h-10 w-10 rounded-xl bg-slate-200/70" />
        </div>
      </div>
      <TableSkeleton columns={5} rows={8} />
    </div>
  );
};

/**
 * Comparison page skeleton matching multi-column side-by-side degree comparison.
 */
export const ComparisonSkeleton: FC<{ columns?: number }> = ({ columns = 3 }) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading course comparison"
      className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden animate-pulse"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="p-4 w-52 text-left">
                <div className="h-4 w-28 rounded bg-slate-200/80" />
              </th>
              {Array.from({ length: columns }, (_, i) => (
                <th key={i} className="p-4 min-w-[240px] text-left border-l border-slate-100">
                  <div className="space-y-2">
                    <div className="h-4 w-36 rounded bg-slate-200/90" />
                    <div className="h-3 w-24 rounded bg-slate-200/60" />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {Array.from({ length: 6 }, (_, rowIndex) => (
              <tr key={rowIndex}>
                <td className="p-4 bg-slate-50/50">
                  <div className="h-3.5 w-32 rounded bg-slate-200/70" />
                </td>
                {Array.from({ length: columns }, (_, colIndex) => (
                  <td key={colIndex} className="p-4 border-l border-slate-100">
                    <div className="h-3.5 w-40 rounded bg-slate-200/70" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/**
 * Document preview skeleton with list panel and preview pane.
 */
export const DocumentPreviewSkeleton: FC = () => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading document preview"
      className="space-y-4 animate-pulse"
    >
      <div className="flex items-center justify-between border-b border-slate-100 p-4">
        <div className="space-y-2">
          <div className="h-5 w-48 rounded bg-slate-200/90" />
          <div className="h-3.5 w-32 rounded bg-slate-200/60" />
        </div>
        <div className="h-9 w-28 rounded-xl bg-slate-200/80" />
      </div>
      <div className="p-6">
        <div className="h-[55vh] rounded-2xl bg-slate-100 border border-slate-200/80 flex flex-col items-center justify-center p-8 space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-slate-200" />
          <div className="h-4 w-52 rounded bg-slate-200/80" />
          <div className="h-3 w-36 rounded bg-slate-200/60" />
        </div>
      </div>
    </div>
  );
};

export { DashboardSkeleton } from '../DashboardSkeleton';
