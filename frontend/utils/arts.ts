// UGC 2025/26 section 2.2.1.1, English PDF pp. 38–41.
// Separate options within a numbered sub-group are alternatives, not extra subjects.
const technology = ['Civil Technology', 'Electrical, Electronic and Information Technology',
  'Agro Technology', 'Mechanical Technology', 'Food Technology', 'Bio-Resource Technology'];
const maths = ['Agricultural Science', 'Mathematics', 'Combined Mathematics'];
const accounts = ['Accounting', 'Business Statistics'];
const social = ['Economics', 'Geography', 'History', 'Home Economics', ...maths,
  'Communication and Media Studies', 'Information & Communication Technology (ICT)',
  ...accounts, 'Political Science', 'Logic & Scientific Method', ...technology];
const religionPairs = [['Buddhism', 'Buddhist Civilization'], ['Hinduism', 'Hindu Civilization'],
  ['Christianity', 'Christian Civilization'], ['Islam', 'Islamic Civilization']];
const religions = [...religionPairs.flat(), 'Greek & Roman Civilization'];
const dance = ['Dance (Sinhala)', 'Dance (Bharatha)'];
const music = ['Music (Oriental)', 'Music (Carnatic)', 'Music (Western)'];
const drama = ['Drama & Theatre (Sinhala)', 'Drama & Theatre (Tamil)', 'Drama & Theatre (English)'];
const aesthetics = ['Art', ...dance, ...music, ...drama];
const national = ['Sinhala', 'Tamil', 'English'];
const classical = ['Arabic', 'Pali', 'Sanskrit'];
const languages = [...national, ...classical, 'Chinese', 'French', 'German', 'Hindi', 'Japanese', 'Malay', 'Russian', 'Korean'];
export const artsSubjects = [...social, ...religions, ...aesthetics, ...languages];
export const isArts = (name: string) => /^arts(?: stream)?$/i.test(name.trim());
export function artsName(name: string) {
  const aliases: Record<string,string> = {
    'English Literature': 'English', 'Media & Communication Studies': 'Communication and Media Studies',
    'Communication & Media Studies': 'Communication and Media Studies', 'ICT': 'Information & Communication Technology (ICT)',
    'Dance (Indigenous)': 'Dance (Sinhala)',
  };
  return aliases[name] ?? name;
}

// Check partial selections too, so only impossible choices are disabled.
export function artsIssue(values: string[]): string {
  const chosen = values.filter(Boolean).map(artsName);
  const count = (group: string[]) => chosen.filter(x => group.includes(x)).length;
  if (chosen.length > 3 || new Set(chosen).size !== chosen.length) return 'distinct';
  if (chosen.some(x => !artsSubjects.includes(x))) return 'unknown';
  if ([technology, maths, accounts].some(group => count(group) > 1)) return 'alternatives';
  if (religionPairs.some(pair => count(pair) > 1)) return 'pair';
  if (count(religions) > 2) return 'religion';
  if ([dance, music, drama].some(group => count(group) > 1) || count(aesthetics) > 2) return 'aesthetic';
  if (chosen.length < 3 || count(social)) return '';
  if (count(languages) === 3) return count(national) === 3 || (count(national) === 1 && count(classical) === 2) ? '' : 'languages';
  return count(languages) === 2 ? '' : 'social';
}

export function artsChoices(choices: string[], selected: string[], index: number) {
  return choices.filter(option => !artsIssue(selected.map((v,i) => i === index ? option : v)));
}

export function artsMatches(degree: string, subjects: string[]) {
  const names = subjects.map(artsName);
  const has = (group: string[]) => names.some(x => group.includes(x));
  switch (degree.trim().toLowerCase()) {
    case 'music': return has(music);
    case 'dance': return has(dance);
    case 'drama & theatre': return has(drama);
    case 'visual arts': case 'art & design': case 'visual & technological arts': return names.includes('Art');
    case 'islamic studies': return has(['Islam', 'Islamic Civilization']);
    case 'arabic language': return names.includes('Arabic');
    case 'teaching english as a second language (tesl)': return names.includes('English');
    case 'communication studies': return has(national);
    case 'financial economics': return names.includes('Economics');
    default: return true;
  }
}
