import { useTranslation } from 'react-i18next';
import { artsIssue, artsSubjects } from '@/utils/arts';

export function ArtsHint({ selected }: { selected: string[] }) {
  const { t } = useTranslation();
  const chosen = selected.filter(Boolean);
  const issue = artsIssue(chosen);
  const reasons = chosen.length < 3 ? [...new Set(artsSubjects.filter(x => !chosen.includes(x))
    .map(x => artsIssue([...chosen, x])).filter(Boolean))] : [];
  return <div role="status" className="my-3 space-y-1 text-sm leading-relaxed text-(--pine)">
    <p>{t('artsRules.' + (issue || (chosen.length === 3 ? 'complete' : 'intro')))}</p>
    {reasons.map(reason => <p key={reason}>{t('artsRules.' + reason)}</p>)}
    <a className="underline" target="_blank" rel="noopener noreferrer"
      href="https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_english.pdf#page=38">UGC 2025/26 · §2.2.1.1</a>
  </div>;
}
