import { artsSubjects } from '../utils/arts';

export const SRI_LANKA_AL_STREAMS = [
  'Physical Science',
  'Biological Science',
  'Commerce',
  'Technology',
  'Arts',
] as const;

export type StreamName = (typeof SRI_LANKA_AL_STREAMS)[number];

export const AL_RESULTS_STREAMS = [...SRI_LANKA_AL_STREAMS, 'Other Stream'] as const;
export const STREAM_FILTER_OPTIONS = ['All', ...AL_RESULTS_STREAMS];

export const STREAM_SUBJECTS_MAP: Record<StreamName | string, string[]> = {
  'Physical Science': [
    'Combined Mathematics',
    'Physics',
    'Chemistry',
    'Information & Communication Technology (ICT)',
    'Higher Mathematics', 'Mathematics', 'Biology', 'Agricultural Science',
  ],
  'Biological Science': [
    'Biology',
    'Chemistry',
    'Physics',
    'Agricultural Science', 'Mathematics', 'Combined Mathematics', 'Higher Mathematics',
    'Information & Communication Technology (ICT)', 'Food Technology', 'Bio-Resource Technology', 'Agro Technology',
  ],
  'Commerce': [
    'Accounting',
    'Business Studies',
    'Economics',
    'Business Statistics',
    'Agricultural Science', 'Geography', 'German', 'Korean', 'Combined Mathematics', 'Mathematics',
    'History', 'Political Science', 'English', 'Logic & Scientific Method', 'French', 'Physics',
    'Information & Communication Technology (ICT)',
  ],
  'Technology': [
    'Engineering Technology',
    'Bio-systems Technology',
    'Science for Technology',
    'Information & Communication Technology (ICT)',
    'Economics', 'Geography', 'Home Economics', 'English', 'Communication and Media Studies',
    'Art', 'Business Studies', 'Agricultural Science', 'Accounting', 'Mathematics',
  ],
  'Arts': artsSubjects,
};

export const ALL_AL_SUBJECTS = Array.from(new Set(Object.values(STREAM_SUBJECTS_MAP).flat()));

export function getStreamForDegree(degreeName: string): string {
  if (!degreeName) return 'General';
  const lower = degreeName.toLowerCase();

  if (
    lower.includes('medicine') ||
    lower.includes('dental') ||
    lower.includes('veterinary') ||
    lower.includes('biological') ||
    lower.includes('agriculture') ||
    lower.includes('nursing') ||
    lower.includes('pharmacy') ||
    lower.includes('allied health') ||
    lower.includes('physiotherapy') ||
    lower.includes('biomedical') ||
    lower.includes('ayurveda') ||
    lower.includes('siddha') ||
    lower.includes('unani') ||
    lower.includes('food science') ||
    lower.includes('animal science') ||
    lower.includes('aquatic') ||
    lower.includes('botany') ||
    lower.includes('zoology')
  ) {
    return 'Biological Science';
  }

  if (
    lower.includes('engineering technology') ||
    lower.includes('bio-systems technology') ||
    lower.includes('biosystems') ||
    lower.includes('technology') ||
    lower.includes('ict') ||
    lower.includes('information technology') ||
    lower.includes('information systems') ||
    lower.includes('software')
  ) {
    return 'Technology';
  }

  if (
    lower.includes('engineering') ||
    lower.includes('physical science') ||
    lower.includes('computer science') ||
    lower.includes('data science') ||
    lower.includes('surveying') ||
    lower.includes('architecture') ||
    lower.includes('quantity surveying') ||
    lower.includes('mathematics') ||
    lower.includes('statistics') ||
    lower.includes('artificial intelligence') ||
    lower.includes('physics') ||
    lower.includes('electronics') ||
    lower.includes('transport') ||
    lower.includes('town & country')
  ) {
    return 'Physical Science';
  }

  if (
    lower.includes('management') ||
    lower.includes('commerce') ||
    lower.includes('business') ||
    lower.includes('accounting') ||
    lower.includes('finance') ||
    lower.includes('marketing') ||
    lower.includes('human resource') ||
    lower.includes('estate management') ||
    lower.includes('hospitality') ||
    lower.includes('banking') ||
    lower.includes('entrepreneurship')
  ) {
    return 'Commerce';
  }

  if (
    lower.includes('arts') ||
    lower.includes('law') ||
    lower.includes('music') ||
    lower.includes('dance') ||
    lower.includes('drama') ||
    lower.includes('visual') ||
    lower.includes('design') ||
    lower.includes('languages') ||
    lower.includes('mass media') ||
    lower.includes('communication') ||
    lower.includes('peace') ||
    lower.includes('social') ||
    lower.includes('sinhala') ||
    lower.includes('tamil') ||
    lower.includes('english') ||
    lower.includes('history') ||
    lower.includes('geography') ||
    lower.includes('political') ||
    lower.includes('buddhist')
  ) {
    return 'Arts';
  }

  return 'General';
}

// Rank subjects that complete common routes. Never hide a less common combination.
export function resultChoices(stream: string, choices: string[], other: string[]) {
  const taken = other.filter(Boolean);
  const available = choices.filter(name => !taken.includes(name));
  if (!taken.length) return available;
  const routes: Record<string, string[][]> = {
    'Physical Science': [
      ['Combined Mathematics','Physics','Chemistry'],
      ['Combined Mathematics','Physics','Information & Communication Technology (ICT)'],
      ['Higher Mathematics','Physics','Chemistry'],
    ],
    'Biological Science': [
      ['Biology','Chemistry','Physics'], ['Biology','Chemistry','Agricultural Science'],
      ['Chemistry','Mathematics','Agricultural Science'], ['Chemistry','Physics','Agricultural Science'],
    ],
    Commerce: [['Accounting','Business Studies','Economics']],
    Technology: [['Engineering Technology','Science for Technology'], ['Bio-systems Technology','Science for Technology']],
  };
  const preferred = new Set((routes[stream] ?? []).filter(route =>
    taken.every(name => route.includes(name) || (stream === 'Technology' &&
      !['Engineering Technology','Bio-systems Technology','Science for Technology'].includes(name)))
  ).flat());
  return available.sort((a,b) => Number(preferred.has(b)) - Number(preferred.has(a)));
}

export function checkStreamOnResultsSheet(stream: string, subjects: string[]) {
  if (subjects.length !== 3 || subjects.some(value => !value)) return false;
  const has = (name: string) => subjects.includes(name);
  switch (stream) {
    case 'Technology':
      return !has('Science for Technology') || has('Engineering Technology') === has('Bio-systems Technology');
    case 'Commerce':
      return ['Business Studies','Economics','Accounting'].filter(has).length < 2;
    case 'Physical Science':
      return !['Combined Mathematics','Higher Mathematics','Physics'].some(has);
    case 'Biological Science':
      return !['Biology','Agricultural Science'].some(has);
    default:
      return false;
  }
}
