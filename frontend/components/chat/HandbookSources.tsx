import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const handbook = 'https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_english.pdf';

export function HandbookSources({ pages, linked }: { pages: number[]; linked?: number[] }) {
  const { i18n } = useTranslation();
  const label = i18n.language?.startsWith('ta') ? 'கையேடு' : i18n.language?.startsWith('si') ? 'අත්පොත' : 'Handbook';
  return <div className="flex items-center gap-1.5 flex-wrap">
    {[...new Set(pages)].filter(p => Number.isInteger(p) && p > 0).map(p => {
      const text = <><FileText aria-hidden className="h-3 w-3" />{label} · PDF {p}</>;
      const style = 'inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-(--pine) text-xs font-bold';
      return linked?.includes(p) && p <= 210
        ? <a key={p} href={handbook + '#page=' + p} target="_blank" rel="noopener noreferrer"
            className={style + ' underline underline-offset-2'}>{text}</a>
        : <span key={p} className={style}>{text}</span>;
    })}
  </div>;
}
