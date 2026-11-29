export const afterOlKeys = {
  all: ['after-ol'] as const,
  courses: () => [...afterOlKeys.all, 'courses'] as const,
  streams: () => [...afterOlKeys.all, 'streams'] as const,
  uniCodes: () => [...afterOlKeys.all, 'uni-codes'] as const,
  olRequirements: () => [...afterOlKeys.all, 'ol-requirements'] as const,
  subjects: () => [...afterOlKeys.all, 'subjects'] as const,
  allPathwayData: () => [...afterOlKeys.all, 'all-pathway-data'] as const,
  structure: (stream: string) => [...afterOlKeys.all, 'structure', stream] as const,
  validate: (stream: string, subjectsKey: string) => [...afterOlKeys.all, 'validate', stream, subjectsKey] as const,
  degrees: (stream: string, subjectsKey: string) => [...afterOlKeys.all, 'degrees', stream, subjectsKey] as const,
  universities: (stream: string | null, courseCode?: string | null) =>
    [...afterOlKeys.all, 'universities', stream ?? 'all', courseCode ?? 'all'] as const,
  careers: (stream?: string | null) => [...afterOlKeys.all, 'careers', stream ?? 'all'] as const,
  allDegrees: (stream: string | null) => [...afterOlKeys.all, 'all-degrees', stream ?? 'all'] as const,
};
