'use client';

import { useState, type FC } from 'react';
import { Bookmark } from 'lucide-react';
import { useSavedCourses } from '@/context/SavedCoursesContext';
import { notify } from '@/lib/notifications';

interface SavedCourseButtonProps {
  uniCode: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function useCourseBookmark(uniCode: string) {
  const { isSaved, toggle, isLoading } = useSavedCourses();
  const [updating, setPending] = useState(false);
  const pending = updating || isLoading || !uniCode.trim() || /^UGC-\d+$/.test(uniCode.trim());
  const saved = isSaved(uniCode);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (pending) return;
    setPending(true);
    const willSave = !saved;
    try {
      await toggle(uniCode);
      if (willSave) {
        notify.success('Course Bookmarked', {
          description: `${uniCode} has been added to your saved courses list.`,
          id: `save-course-${uniCode}`,
        });
      } else {
        notify.info('Course Removed', {
          description: `${uniCode} has been removed from your saved courses.`,
          id: `save-course-${uniCode}`,
        });
      }
    } catch (err: any) {
      notify.error('Failed to update bookmark', {
        description: err?.message || 'Could not update saved course.',
      });
    } finally {
      setPending(false);
    }
  };

  return { saved, pending, handleClick };
}

export const SavedCourseButton: FC<SavedCourseButtonProps> = ({ uniCode, size = 'md', className = '' }) => {
  const { saved, pending, handleClick } = useCourseBookmark(uniCode);
  const sizeClasses = size === 'sm' ? 'p-2 min-w-9 min-h-9 justify-center' : 'p-2 min-w-10 min-h-10 justify-center';
  const iconClasses = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? 'Remove from saved courses' : 'Save course'}
      aria-pressed={saved}
      aria-busy={pending}
      disabled={pending}
      className={`inline-flex items-center rounded-lg border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--portal-accent,#1b497d)]/30 ${
        sizeClasses
      } ${
        saved
          ? 'bg-[var(--portal-accent,#1b497d)] border-[var(--portal-accent,#1b497d)] text-white shadow-sm'
          : 'bg-white border-slate-200/80 text-slate-400 hover:text-[var(--portal-accent,#1b497d)] hover:border-[var(--portal-accent,#1b497d)]'
      } ${pending ? 'opacity-60' : ''} ${className}`}
    >
      <Bookmark className={`${iconClasses} ${saved ? 'fill-current' : ''}`} />
    </button>
  );
};