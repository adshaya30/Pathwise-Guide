import type { TFunction } from 'i18next';

/**
 * Returns translated stream name if available in locale, else the original name.
 */
export function getStreamTranslation(streamName: string | undefined | null, t: TFunction): string {
  if (!streamName) return '';
  return t(`streams.${streamName}`, { defaultValue: streamName });
}

/**
 * Returns translated subject name if available in locale, else the original name.
 */
export function getSubjectTranslation(subjectName: string | undefined | null, t: TFunction): string {
  if (!subjectName) return '';
  return t(`subjects.${subjectName}`, { defaultValue: subjectName });
}

/**
 * Returns translated district name if available in locale, else the original name.
 */
export function getDistrictTranslation(districtName: string | undefined | null, t: TFunction): string {
  if (!districtName) return '';
  return t(`districts.${districtName}`, { defaultValue: districtName });
}

/**
 * Returns translated career or course title if available in locale, else the original name.
 */
export function getCourseTranslation(courseName: string | undefined | null, t: TFunction): string {
  if (!courseName) return '';
  return t(`careerNames.${courseName}`, { defaultValue: courseName });
}

/**
 * Returns translated university campus name if available in locale, else the original name.
 */
export function getUniversityTranslation(uniName: string | undefined | null, t: TFunction): string {
  if (!uniName) return '';
  return t(`universitiesList.${uniName}`, { defaultValue: uniName });
}
