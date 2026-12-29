export const ACADEMIC_YEAR_OPTIONS = [
  '2025/26',
  '2024/25',
] as const;

export type AcademicYearOption = (typeof ACADEMIC_YEAR_OPTIONS)[number];

export function isCurrentIntake(year?: string | null) {
  return /^2025[/-](?:20)?26$/.test(year?.replace(/\s/g, '') ?? '');
}
