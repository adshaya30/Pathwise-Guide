'use client';

import { Suspense } from 'react';
import { UniversityCoursesPage } from '@/components/after-al/pages/UniversityCoursesPage';

export default function CoursesRoute() {
  return (
    <Suspense fallback={null}>
      <UniversityCoursesPage />
    </Suspense>
  );
}
