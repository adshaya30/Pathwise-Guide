'use client';

import { useTranslation } from 'react-i18next';
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
  showItemCount?: boolean;
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage = 10,
  showItemCount = true,
  className = '',
}) => {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 7;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = totalItems ? Math.min(currentPage * itemsPerPage, totalItems) : currentPage * itemsPerPage;

  return (
    <div className={`pw-pagination flex flex-wrap items-center justify-between gap-4 py-4 px-3 sm:px-6 border-t border-(--line) bg-[#fff8e9] ${className}`}>
      {/* Item count text */}
      {showItemCount && totalItems !== undefined ? (
        <div className="text-xs font-medium text-[#435e50]">
          {t('portal.showing')} <span className="font-bold text-(--ink)">{startItem}</span> {t('portal.to')}{' '}
          <span className="font-bold text-(--ink)">{endItem}</span> {t('portal.of')}{' '}
          <span className="font-bold text-(--ink)">{totalItems}</span> {t('portal.results')}
        </div>
      ) : (
        <div className="text-xs font-medium text-[#435e50]">
          {t('portal.page')} <span className="font-bold text-(--ink)">{currentPage}</span> {t('portal.of')}{' '}
          <span className="font-bold text-(--ink)">{totalPages}</span>
        </div>
      )}

      {/* Pagination Controls */}
      <div className="pw-page-controls flex items-center gap-1.5">
        {/* Previous Button */}
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            currentPage === 1
              ? 'text-[#68766a] bg-[#f2eddf] border border-[#dedbc9] cursor-not-allowed'
              : 'text-(--pine) bg-[#fffdf7] border border-(--line) hover:bg-[#ffebac] hover:text-(--ink) hover:border-(--gold) shadow-2xs cursor-pointer'
          }`}
          aria-label="Previous Page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('portal.prev')}</span>
        </button>

        {/* Page Numbers */}
        <div className="flex items-center gap-1">
          {getPageNumbers().map((page, idx) => {
            if (page === '...') {
              return (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-2 py-1 text-xs text-[#435e50] font-bold select-none"
                >
                  ...
                </span>
              );
            }

            const pageNum = Number(page);
            const isActive = pageNum === currentPage;

            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => onPageChange(pageNum)}
                className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-(--pine) text-(--paper) ring-2 ring-(--gold) shadow-sm'
                    : 'text-(--pine) bg-[#fffdf7] border border-(--line) hover:bg-[#ffebac] hover:text-(--ink) hover:border-(--gold) shadow-2xs'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        {/* Next Button */}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            currentPage === totalPages
              ? 'text-[#68766a] bg-[#f2eddf] border border-[#dedbc9] cursor-not-allowed'
              : 'text-(--pine) bg-[#fffdf7] border border-(--line) hover:bg-[#ffebac] hover:text-(--ink) hover:border-(--gold) shadow-2xs cursor-pointer'
          }`}
          aria-label="Next Page"
        >
          <span className="hidden sm:inline">{t('common.next')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
