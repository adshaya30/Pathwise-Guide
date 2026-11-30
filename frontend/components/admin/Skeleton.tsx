import React from 'react';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className = '', ...props }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200/80 ${className}`}
      {...props}
    />
  );
}

interface TableSkeletonRowsProps {
  rows?: number;
  cols?: number;
  colWidths?: string[];
}

export function TableSkeletonRows({
  rows = 5,
  cols = 5,
  colWidths,
}: TableSkeletonRowsProps) {
  // Generate random-looking deterministic widths for natural look
  const defaultWidths = ['w-3/4', 'w-1/2', 'w-2/3', 'w-1/3', 'w-4/5', 'w-1/4'];

  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-b border-slate-100/80">
          {Array.from({ length: cols }).map((_, cIdx) => {
            const widthClass =
              colWidths && colWidths[cIdx]
                ? colWidths[cIdx]
                : defaultWidths[(rIdx + cIdx) % defaultWidths.length];

            return (
              <td key={cIdx} className="px-4 py-3.5">
                <Skeleton className={`h-4 ${widthClass}`} />
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-${count} gap-4`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
          <Skeleton className="h-3 w-20 mb-3" />
          <Skeleton className="h-7 w-16" />
        </div>
      ))}
    </div>
  );
}
