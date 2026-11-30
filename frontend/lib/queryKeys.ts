export type CourseDataTable = string;
export type DocumentFilterParams = Record<string, any>;

export const adminQueryKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  courseSummary: ['admin', 'course-summary'] as const,
  courseData: (table: CourseDataTable, params: { search?: string; academicYear?: string } = {}) =>
    ['admin', table === 'uniCodes' ? 'uni-codes' : table, params] as const,
  courseDataRoot: (table: CourseDataTable) =>
    ['admin', table === 'uniCodes' ? 'uni-codes' : table] as const,
  universities: (params: { search?: string; page?: number; size?: number; status?: string } = {}) =>
    ['admin', 'universities', params] as const,
  universitiesRoot: ['admin', 'universities'] as const,
  pendingUniversities: ['admin', 'universities', 'pending'] as const,
  users: (params: { search?: string; status?: string; page?: number; size?: number } = {}) =>
    ['admin', 'users', params] as const,
  usersRoot: ['admin', 'users'] as const,
  dataQuality: ['admin', 'data-quality'] as const,
  auditLogs: (params: { search?: string; entity?: string; page?: number; size?: number } = {}) =>
    ['admin', 'audit-logs', params] as const,
  documents: (params: DocumentFilterParams = {}) => ['admin', 'documents', params] as const,
  documentsRoot: ['admin', 'documents'] as const,
  document: (id: string | number) => ['admin', 'documents', 'detail', id] as const,
  documentPdf: (id: string | number) => ['admin', 'documents', 'pdf', id] as const,
  documentPages: (id: string | number) => ['admin', 'documents', 'pages', id] as const,
  documentExtraction: (id: string | number) => ['admin', 'documents', 'extraction', id] as const,
  courseOfferingEdits: (documentId: number) => ['admin', 'course-offering-edits', documentId] as const,
  cutoffEdits: (documentId: number) => ['admin', 'cutoff-edits', documentId] as const,
  artsBaskets: (params: Record<string, unknown> = {}) => ['admin', 'arts-baskets', params] as const,
  artsBasketsRoot: ['admin', 'arts-baskets'] as const,
  artsBasketDetails: (basketId: number) => ['admin', 'arts-baskets', 'details', basketId] as const,
  artsBasketReviews: ['admin', 'arts-baskets', 'reviews'] as const,
  districts: (params: { search?: string; page?: number; size?: number } = {}) => ['admin', 'districts', params] as const,
  settings: ['admin', 'settings'] as const,
} as const;

export const studentQueryKeys = {
  all: ['student'] as const,
  afterAl: ['student', 'after-al'] as const,
  latestResults: () => ['student', 'after-al', 'latest-results'] as const,
  catalog: (studentKey?: string) => ['student', 'after-al', 'catalog', studentKey ?? 'anonymous'] as const,
  cutoffFilters: () => ['student', 'after-al', 'cutoff-filters'] as const,
  cutoffs: (params: { academicYear?: string; district?: string; search?: string } = {}) =>
    ['student', 'after-al', 'cutoffs', params] as const,
  cutoffsRoot: ['student', 'after-al', 'cutoffs'] as const,
  courseDetail: (uniCode: string) => ['student', 'after-al', 'course-detail', uniCode] as const,
  savedCourses: () => ['student', 'saved-courses'] as const,
} as const;

export const afterOlKeys = {
  all: ['after-ol'] as const,
  streams: () => [...afterOlKeys.all, 'streams'] as const,
  subjects: () => [...afterOlKeys.all, 'subjects'] as const,
  structure: (stream: string) => [...afterOlKeys.all, 'structure', stream] as const,
  validate: (stream: string, subjectsKey: string) => [...afterOlKeys.all, 'validate', stream, subjectsKey] as const,
  degrees: (stream: string, subjectsKey: string) => [...afterOlKeys.all, 'degrees', stream, subjectsKey] as const,
  universities: (stream: string | null, courseCode?: string | null) =>
    [...afterOlKeys.all, 'universities', stream ?? 'all', courseCode ?? 'all'] as const,
  careers: (stream?: string | null) => [...afterOlKeys.all, 'careers', stream ?? 'all'] as const,
  allDegrees: (stream: string | null) => [...afterOlKeys.all, 'all-degrees', stream ?? 'all'] as const,
} as const;

