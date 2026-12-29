'use client';

import { useEffect, useRef, useState } from 'react';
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
// A session snapshot may be stale on another device. Only a successful
// server claim may trigger an automatic guide. Replay never consumes a guide.
const claimed = new Set<string>();
// The portal can remount while the profile loads. Let the replacement header
// receive the first server decision instead of consuming the same guide twice.
const decisions = new Map<string, Promise<boolean>>();
function claimOnce(key: string, url: string) {
  const pending = decisions.get(key);
  if (pending) return pending;
  const request = sessionFetch(url, { method: 'POST' }).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const data = await response.json();
    if (typeof data?.show !== 'boolean') throw new Error('Invalid guide response');
    return data.show as boolean;
  });
  decisions.set(key, request);
  const clear = () => { if (decisions.get(key) === request) decisions.delete(key); };
  void request.then(() => window.setTimeout(clear, 5000), clear);
  return request;
}
type Props = { page: string; replay?: boolean };
export function QuickGuide({ page, replay = false }: Props) {
  const { user } = useAuth();
  const account = user?.role === 'USER' ? user.id : undefined;
  const pending = user?.pendingGuides;
  const { i18n } = useTranslation();
  const tr = (en: string, ta: string, si: string) => guideText(i18n.language || 'en', en, ta, si);
  const root = useRef<HTMLDivElement>(null);
  const [topic, setTopic] = useState('');
  const [cycle, setCycle] = useState(0);
  const [step, setStep] = useState(0);
  const [pastLanguage, setPastLanguage] = useState(false);
  const dashboard = page === 'dashboard' || page === 'before';
  const wantsLanguage = dashboard && !pastLanguage && (replay || !!pending?.includes('language'));
  const feature = wantsLanguage ? 'language' : page;
  const offered = !!pending?.includes(feature);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    if (replay) {
      setTopic(feature);
      host.scrollIntoView({ block: 'center' });
      return;
    }
    if (!account || !offered) return;
    const key = account + ':' + feature;
    if (claimed.has(key)) {
      if (wantsLanguage) setPastLanguage(true);
      return;
    }
    let active = true;
    // Do not consume a guide for a section below the fold.
    const observer = new IntersectionObserver((entries) => {
      if (!active || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const url =
        API_BASE_URL +
        '/user/guides/' +
        encodeURIComponent(feature) +
        '?account=' +
        encodeURIComponent(account);
      void claimOnce(key, url)
        .then(show => {
          if (!active) return;
          claimed.add(key);
          decisions.delete(key);
          if (show) setTopic(feature);
          else if (wantsLanguage) setPastLanguage(true);
        })
        .catch(() => {
          /* Offline or unavailable backend: leave the page usable. */
        });
    });
    observer.observe(host);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [account, offered, feature, replay, wantsLanguage]);

  useEffect(() => {
    if (!topic) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    setStep(reduce.matches ? 3 : 0);
    const timers = reduce.matches
      ? []
      : [950, 2050, 3350].map((delay, i) => window.setTimeout(() => setStep(i + 1), delay));
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTopic('');
    };
    document.addEventListener('keydown', close);
    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', close);
    };
  }, [topic, cycle]);

  // The real globe retains its existing preference and account handlers.
  useEffect(() => {
    if (topic !== 'language') return;
    const globe = root.current?.parentElement?.querySelector<HTMLButtonElement>(
      'header .pw-language > button',
    );
    if (!globe) return;
    globe.classList.add(styles.globe);
    const opened = () => {
      setTopic('');
      setPastLanguage(true);
    };
    globe.addEventListener('click', opened);
    return () => {
      globe.classList.remove(styles.globe);
      globe.removeEventListener('click', opened);
    };
  }, [topic, page]);

  useEffect(() => {
    if (topic !== 'dashboard') return;
    const paths = ['results', 'eligibility', 'ai'];
    const target = document.querySelector<HTMLElement>(
      '.pw-rail a[href="/after-al/' + paths[Math.min(step, 2)] + '"]',
    );
    target?.classList.add(styles.globe);
    return () => target?.classList.remove(styles.globe);
  }, [topic, step]);

  const next = () => {
    setTopic('');
    setPastLanguage(true);
  };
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
    eligibility: check,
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
        return (
          <>
            {chip(results, 1)}→{chip(check, 2)}
            {step === 3 && <b>✓ {tr('Eligible', 'தகுதி உண்டு', 'සුදුසුයි')}</b>}
          </>
        );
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
  return (
    <div ref={root} className={styles.host}>
      {page === 'explorer' && !topic && (
        <button type="button" className={styles.open} onClick={() => setTopic('explorer')}>
          <RotateCcw size={15} />
          {tr('Show tips', 'வழிகாட்டியைக் காட்டு', 'ඉඟි බලන්න')}
        </button>
      )}
      {topic && (
        <aside className={styles.card} data-guide={topic} aria-label={titles[topic]}>
          <div className={styles.bar}>
            <strong>{titles[topic]}</strong>
            {topic !== 'language' && <small>{example}</small>}
            <button
              type="button"
              aria-label={tr('Replay', 'மீண்டும் காட்டு', 'නැවත බලන්න')}
              onClick={() => setCycle((c) => c + 1)}
            >
              <RotateCcw size={16} />
            </button>
            {topic === 'language' && (
              <button type="button" onClick={next}>
                {tr('Next', 'அடுத்து', 'ඊළඟ')}
              </button>
            )}
            <button type="button" aria-label={tr('Dismiss', 'மூடு', 'වසන්න')} onClick={() => setTopic('')}>
              <X size={18} />
            </button>
          </div>
          <div key={topic + cycle} className={styles.demo}>
            {demo()}
          </div>
        </aside>
      )}
    </div>
  );
}
