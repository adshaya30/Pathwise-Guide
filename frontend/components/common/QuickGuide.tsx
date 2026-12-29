'use client';

import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bookmark, Globe, Hand, Menu, RotateCcw, Send, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES, applyLanguage } from '@/i18n';
import { saveLanguagePreference } from './LanguageSelector';
import { useAuth } from '@/context/AuthContext';
import { sessionFetch } from '@/services/authApiService';
import { API_BASE_URL } from '@/lib/apiConfig';
import styles from './QuickGuide.module.css';

const pages: Record<string, string> = {
  '/after-al/dashboard': 'dashboard',
  '/before-al/dashboard': 'before',
  '/after-al/results': 'results',
  '/after-al/eligibility': 'eligibility',
  '/after-al/zscore': 'scores',
  '/after-al/saved': 'saved',
  '/before-al/saved-courses': 'saved',
  '/after-al/ai': 'ai',
  '/before-al/pathwise-ai': 'ai',
  '/before-al/streams-and-subjects': 'subjects',
  '/before-al/interest': 'subjects',
  '/before-al/course': 'saved',
  '/after-al/courses': 'saved',
};
export function guideFor(path: string) {
  return pages[path.replace(/\/$/, '')];
}
export function guideText(lang: string, en: string, ta: string, si: string) {
  return lang.startsWith('ta') ? ta : lang.startsWith('si') ? si : en;
}
// The signed-in profile already contains the server's pending list. Never
// consume a tip while rendering, prefetching, switching pages or unmounting.
const completed = new Set<string>();
function acknowledge(account: string, feature: string) {
  const key = account + ':' + feature;
  if (completed.has(key)) return;
  completed.add(key);
  const url = API_BASE_URL + '/user/guides/' + encodeURIComponent(feature) +
    '?account=' + encodeURIComponent(account);
  void sessionFetch(url, {method: 'POST'}).then(async response => {
    if (!response.ok || typeof (await response.json()).show !== 'boolean') throw new Error();
  }).catch(() => completed.delete(key));
}

const menu = 'header button[aria-label="Open menu"]';
const targets: Record<string, string[]> = {
  language: ['header .pw-language > button'],
  dashboard: ['.pw-rail a[href="/after-al/results"]',menu,'.pw-campus button'],
  before: ['#portal-main a[href*="/before-al/interest"]','#portal-main a',menu],
  subjects: ['.pw-subject-grid button','[aria-labelledby="stream-picker-heading"] button',
             '#portal-main button.min-h-24[aria-pressed]'],
  results: ['.pw-results form select','.pw-results input[role="combobox"]'],
  eligibility: ['[data-tip-target="eligible"]','[data-tip-target="enter-results"]'],
  saved: ['#portal-main button[aria-label="Save course"]','#portal-main button[aria-label="Remove from saved courses"]',
          '.pw-rail a[href="/after-al/courses"]',menu],
  scores: ['#portal-main input','#portal-main button'],
  ai: ['.pw-ai form input','.pw-ai input','.pw-ai textarea'],
  explorer: ['#cutoff-explorer select'],
};

type Props = { page: string; replay?: boolean };
export function QuickGuide({ page, replay = false }: Props) {
  const { user } = useAuth();
  const account = user?.role === 'USER' ? user.id : undefined;
  const { i18n } = useTranslation();
  const tr = (en: string, ta: string, si: string) => guideText(i18n.language || 'en', en, ta, si);
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState('');
  const [cycle, setCycle] = useState(0);
  const [step, setStep] = useState(0);
  const [pastLanguage, setPastLanguage] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [needsResults, setNeedsResults] = useState(false);
  const dashboard = page === 'dashboard' || page === 'before';
  const pending = user?.pendingGuides;
  const canShow = (id: string) => replay || Boolean(account && pending?.includes(id) && !completed.has(account + ':' + id));
  const feature = dashboard && !pastLanguage && canShow('language') ? 'language' : page;
  const offered = canShow(feature);
  useEffect(() => {
    if (!account || !offered || dismissed) return;
    if (page !== 'explorer') {
      const frame = requestAnimationFrame(() => setTopic(feature));
      return () => cancelAnimationFrame(frame);
    }
    const host = root.current;
    if (!host) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        setTopic(feature);
      }
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [account, dismissed, offered, feature, page]);

  const finish = (advance = false) => {
    if (!replay && account && pending?.includes(topic)) acknowledge(account, topic);
    setTopic('');
    if (advance && topic === 'language') setPastLanguage(true);
    else setDismissed(true);
  };
  const next = () => finish(true);
  const action = useRef(finish);
  useLayoutEffect(() => { action.current = finish; });

  // Render outside the dashboard's scrolling and clipping containers. Point
  // at a real control, including when async course data replaces a skeleton.
  useLayoutEffect(() => {
    const box = card.current;
    const halo = ring.current;
    if (!topic || !box || !halo) return;
    let target: HTMLElement | undefined;
    let frame = 0;
    const place = () => {
      if (document.querySelector('header button[aria-expanded="true"]')) {
        halo.hidden = true;
        box.style.visibility = 'hidden';
        return;
      }
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      const visible = (element: HTMLElement) => {
        const r = element.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= w + 1 &&
          r.top >= 0 && r.bottom <= h && getComputedStyle(element).visibility !== 'hidden';
      };
      target = undefined;
      for (const selector of targets[topic] ?? []) {
        target = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(visible);
        if (target) break;
      }
      setNeedsResults(target?.dataset.tipTarget === 'enter-results');
      const r = target?.getBoundingClientRect();
      const width = box.offsetWidth, height = box.offsetHeight;
      const cx = r ? r.left + r.width / 2 : w / 2;
      const mainLeft = target?.closest('main')?.getBoundingClientRect().left ?? 0;
      const left = Math.min(w - width - 12, Math.max(mainLeft + 12, cx - width / 2));
      const above = r && (topic === 'eligibility' || r.bottom + 18 + height > h - 10) && r.top > height + 20;
      const y = r ? (above ? r.top - height - 17 : r.bottom + 17) : h - height - 22;
      box.style.left = left + 'px';
      box.style.top = Math.max(8,Math.min(h - height - 8,y)) + 'px';
      box.style.setProperty('--tip-x', Math.max(20,Math.min(width - 20,cx - left)) + 'px');
      box.dataset.side = r ? (above ? 'above' : 'below') : 'floating';
      box.style.visibility = 'visible';
      halo.hidden = !r;
      if (r) Object.assign(halo.style, {
        top: r.top - 4 + 'px', left: r.left - 4 + 'px',
        width: r.width + 8 + 'px', height: r.height + 8 + 'px',
      });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const activate = (event: MouseEvent) => {
      if (target && event.target instanceof Node && target.contains(event.target)) action.current(true);
    };
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') action.current();
    };
    place();
    const resize = new ResizeObserver(schedule);
    resize.observe(box);
    const changes = new MutationObserver(schedule);
    changes.observe(document.body, {subtree:true,childList:true,attributeFilter:['aria-expanded']});
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', schedule, true);
    document.addEventListener('click', activate, true);
    document.addEventListener('keydown', close);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      changes.disconnect();
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, true);
      document.removeEventListener('click', activate, true);
      document.removeEventListener('keydown', close);
    };
  }, [topic]);

  useEffect(() => {
    if (!topic) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = requestAnimationFrame(() => setStep(reduce ? 3 : 0));
    const timers = reduce ? [] : [750,1650,2600].map((delay,i) =>
      window.setTimeout(() => setStep(i+1), delay));
    return () => { cancelAnimationFrame(frame); timers.forEach(clearTimeout); };
  }, [topic,cycle]);

  const results = tr('My A/L results', 'என் உ/த முடிவுகள்', 'මගේ උ/පෙළ ප්‍රතිඵල');
  const check = tr('Check eligibility', 'தகுதியைச் சரிபார்', 'සුදුසුකම් බලන්න');
  const save = tr('Save a course', 'பாடநெறியைச் சேமி', 'පාඨමාලාව සුරකින්න');
  const saved = tr('Saved', 'சேமித்தது', 'සුරකින ලදී');
  const physics = tr('Physics', 'பௌதிகவியல்', 'භෞතික විද්‍යාව');
  const maths = tr('Combined Maths', 'இணைந்த கணிதம்', 'සංයුක්ත ගණිතය');
  const chemistry = tr('Chemistry', 'இரசாயனவியல்', 'රසායන විද්‍යාව');
  const score = tr('Z-score', 'Z-புள்ளி', 'Z අගය');
  const language = tr('Change language', 'மொழியை மாற்று', 'භාෂාව වෙනස් කරන්න');
  const subjectTitle = tr('Choose three subjects', '3 பாடங்களைத் தேர்வு செய்', 'විෂයන් 3ක් තෝරන්න');
  const example = tr('Example', 'உதாரணம்', 'උදාහරණය');
  const titles: Record<string, string> = {
    language,
    dashboard: tr('Explore the menu', 'பட்டியலைப் பார்', 'මෙනුව බලන්න'),
    results: tr('Enter your results', 'முடிவுகளை உள்ளிடு', 'ප්‍රතිඵල ඇතුළත් කරන්න'),
    eligibility: needsResults ? tr('Add your results first', 'முதலில் முடிவுகளை உள்ளிடுங்கள்', 'මුලින් ප්‍රතිඵල ඇතුළත් කරන්න')
      : tr('Tap Eligible to see your matches', '‘தகைமையுடையவை’ என்பதைத் தட்டுங்கள்', '‘සුදුසුකම් ලත්’ ඔබන්න'),
    explorer: tr('Find cutoffs', 'வெட்டுப்புள்ளிகளைத் தேடு', 'කඩඉම් ලකුණු සොයන්න'),
    scores: tr('Compare scores', 'புள்ளிகளை ஒப்பிடு', 'ලකුණු සසඳන්න'),
    saved: save,
    ai: tr('Ask Roo', 'Roo-விடம் கேள்', 'Rooගෙන් අසන්න'),
    before: subjectTitle,
    subjects: subjectTitle,
  };
  const chip = (label: string, at: number) => (
    <span key={label} className={styles.chip} data-on={step >= at}>
      {label}
      {step === at - 1 && <Hand className={styles.hand} size={21} />}
    </span>
  );
  const demo = () => {
    switch (topic) {
      case 'language':
        return (
          <>
            <Globe size={20} />
            {SUPPORTED_LANGUAGES.map(({ code, nativeName }, index) => (
              <button
                type="button"
                key={code}
                lang={code}
                className={styles.open}
                aria-pressed={i18n.language === code}
                onClick={() => {
                  applyLanguage(code);
                  saveLanguagePreference(code);
                  next();
                }}
              >
                <span className={styles.chip} data-on={i18n.language === code}>
                  {nativeName}
                  {step === index && <Hand className={styles.hand} size={21} />}
                </span>
              </button>
            ))}
          </>
        );
      case 'dashboard':
        return (
          <>
            <Menu size={20} />
            {chip(results, 1)}
            {chip(check, 2)}
            {chip('PathWise AI', 3)}
          </>
        );
      case 'results':
        return (
          <>
            {chip(physics + ' · ' + (step >= 1 ? 'A' : '—'), 1)}
            {chip(chemistry + ' · ' + (step >= 2 ? 'B' : '—'), 2)}
            {chip(maths + ' · ' + (step >= 3 ? 'A' : '—'), 3)}
            {chip(score + ' · ' + (step >= 3 ? '1.8420' : '—'), 3)}
          </>
        );
      case 'eligibility':
        return null;
      case 'scores':
        return (
          <>
            {chip(score + ' 1.8420', 1)}
            {step >= 2 && '>'}
            {chip(tr('Cutoff', 'வெட்டுப்புள்ளி', 'කඩඉම') + ' 1.7500', 2)}
            {step === 3 && '✓'}
          </>
        );
      case 'explorer':
        return (
          <>
            {chip(step >= 1 ? tr('Jaffna', 'யாழ்ப்பாணம்', 'යාපනය') : tr('District', 'மாவட்டம்', 'දිස්ත්‍රික්කය'), 1)}
            {chip(
              step >= 2
                ? tr('Physical Science', 'பௌதிக விஞ்ஞானம்', 'භෞතික විද්‍යා')
                : tr('Stream', 'பிரிவு', 'විෂය ධාරාව'),
              2,
            )}
            {step === 3 && <b>→ {subjectTitle}</b>}
          </>
        );
      case 'saved':
        return (
          <>
            {tr('Computer Science', 'கணினி விஞ்ஞானம்', 'පරිගණක විද්‍යාව')}
            <span className={styles.chip} data-on={step >= 2}>
              <Bookmark size={18} fill={step >= 2 ? 'currentColor' : 'none'} />
              {step === 1 && <Hand className={styles.hand} size={21} />}
            </span>
            {step >= 2 && <b>✓ {saved}</b>}
          </>
        );
      case 'ai':
        return (
          <>
            <span className={styles.question}>
              {tr('What is a cutoff?', 'வெட்டுப்புள்ளி என்றால் என்ன?', 'කඩඉම් ලකුණ යනු කුමක්ද?')}
            </span>
            <Send size={16} />
            {step === 3 && (
              <b>
                Roo ·{' '}
                {tr(
                  'The minimum score for selection.',
                  'தெரிவுக்கான குறைந்தபட்சப் புள்ளி.',
                  'තේරීමට අවශ්‍ය අවම ලකුණ.',
                )}
              </b>
            )}
          </>
        );
      default:
        return (
          <>
            {chip(maths, 1)}
            {chip(physics, 2)}
            {chip(chemistry, 3)}
            {step === 3 && <b>→ {tr('Explore engineering', 'பொறியியலை ஆராய்', 'ඉංජිනේරු විකල්ප බලන්න')}</b>}
          </>
        );
    }
  };
  const sample = !['language', 'eligibility', 'dashboard'].includes(topic);
  return (
    <div ref={root} style={{flex:'none'}}>
      {page === 'explorer' && !topic && (
        <button type="button" className={styles.open} onClick={() => setTopic('explorer')}>
          <RotateCcw size={15} />
          {tr('Show tips', 'வழிகாட்டியைக் காட்டு', 'ඉඟි බලන්න')}
        </button>
      )}
      {topic && createPortal(<>
        <div ref={ring} data-tip-ring="" aria-hidden="true" className={styles.ring}
          style={{position:'fixed',zIndex:10000,pointerEvents:'none'}} />
        <aside key={topic} ref={card} data-guide={topic} className={styles.card}
          aria-label={titles[topic]} role="region"
          style={{position:'fixed',visibility:'hidden',zIndex:10001,width:'min(332px, calc(100vw - 24px))',
            background:'#004638',color:'white',padding:'14px 16px',borderRadius:18,
            boxShadow:'0 10px 32px #002a2240',fontSize:14,lineHeight:1.45}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <strong style={{flex:1}}>{titles[topic]}</strong>
            {sample && <small>{example}</small>}
            {topic !== 'eligibility' && <button type="button" aria-label={tr('Replay','மீண்டும் காட்டு','නැවත බලන්න')} onClick={() => setCycle(c => c+1)}>
              <RotateCcw size={16} />
            </button>}
            <button type="button" aria-label={tr('Dismiss','மூடு','වසන්න')} onClick={() => finish()}>
              <X size={18} />
            </button>
          </div>
          {topic !== 'eligibility' && <div key={topic + cycle} className={styles.demo}>{demo()}</div>}
          <div className={styles.footer}>
            {topic === 'language' && <span>● ○</span>}
            {dashboard && topic !== 'language' && <span>○ ●</span>}
            <button type="button" className={styles.done} onClick={next}>
              {topic === 'language' ? tr('Next','அடுத்து','ඊළඟ') : tr('Got it','சரி','හරි')}
            </button>
          </div>
        </aside>
      </>,document.body)}
    </div>
  );
}
