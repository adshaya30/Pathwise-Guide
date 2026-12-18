'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
type Platform = 'desktop' | 'android' | 'ios' | 'installed';

const InstallContext = createContext<{
  prompt: InstallPrompt | null;
  clearPrompt: () => void;
  installed: boolean;
}>({ prompt: null, clearPrompt: () => {}, installed: false });

function getPlatform(): Platform {
  if (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone) return 'installed';
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/i.test(navigator.userAgent) ? 'android' : 'desktop';
}

function subscribePlatform(notify: () => void) {
  const media = window.matchMedia('(display-mode: standalone)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => {
      setPrompt(null);
      setInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    // Do not register in development, where stale assets complicate hot reload.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((error: unknown) => console.warn('PathWise service worker registration failed', error));
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return (
    <InstallContext.Provider value={{ prompt, clearPrompt: () => setPrompt(null), installed }}>
      {children}
    </InstallContext.Provider>
  );
}

const copy = {
  en: {
    install: 'Install PathWise App',
    ios: 'Open this page in Safari, tap Share, then Add to Home Screen.',
    android: 'Open this page in Chrome, tap the browser menu (⋮), then Install app or Add to Home screen.',
    desktop: 'Use your browser’s install option in the address bar or menu, if available.',
    close: 'Close instructions',
  },
  ta: {
    install: 'PathWise செயலியை நிறுவவும்',
    ios: 'Safari-இல் இந்தப் பக்கத்தைத் திறந்து, Share என்பதை அழுத்தி Add to Home Screen என்பதைத் தேர்ந்தெடுக்கவும்.',
    android: 'Chrome-இல் இந்தப் பக்கத்தைத் திறந்து, மெனுவில் (⋮) Install app அல்லது Add to Home screen என்பதைத் தேர்ந்தெடுக்கவும்.',
    desktop: 'உங்கள் உலாவியின் முகவரிப் பட்டியில் அல்லது மெனுவில் உள்ள Install விருப்பத்தைப் பயன்படுத்தவும்.',
    close: 'வழிமுறைகளை மூடவும்',
  },
  si: {
    install: 'PathWise යෙදුම ස්ථාපනය කරන්න',
    ios: 'Safari තුළ මෙම පිටුව විවෘත කර Share ඔබන්න. ඉන්පසු Add to Home Screen තෝරන්න.',
    android: 'Chrome තුළ මෙම පිටුව විවෘත කර මෙනුවෙන් (⋮) Install app හෝ Add to Home screen තෝරන්න.',
    desktop: 'ඔබේ බ්‍රවුසරයේ ලිපින තීරුවේ හෝ මෙනුවේ Install විකල්පය තිබේ නම් භාවිත කරන්න.',
    close: 'උපදෙස් වසන්න',
  },
};

export function PwaInstallButton() {
  const { prompt, clearPrompt, installed } = useContext(InstallContext);
  const platform = useSyncExternalStore(subscribePlatform, getPlatform, (): Platform => 'desktop');
  const [showHelp, setShowHelp] = useState(false);
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage?.split('-')[0];
  const labels = lang === 'ta' || lang === 'si' ? copy[lang] : copy.en;

  if (installed || platform === 'installed' || (!prompt && platform === 'desktop' && !showHelp)) return null;

  async function install() {
    if (!prompt) {
      setShowHelp((value) => !value);
      return;
    }
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === 'accepted') setShowHelp(false);
    } catch {
      setShowHelp(true);
    } finally {
      clearPrompt();
    }
  }

  return (
    <div className="mb-6 flex w-full max-w-md flex-col items-center gap-2">
      <button type="button" onClick={install} aria-expanded={showHelp} aria-controls="pwa-install-help"
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-dark px-5 py-2.5 text-sm font-semibold text-teal-dark transition-colors hover:bg-teal-dark/5">
        <span>{labels.install}</span>
      </button>
      <div id="pwa-install-help" hidden={!showHelp} className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-secondary shadow-sm">
        <p>{platform === 'ios' ? labels.ios : platform === 'android' ? labels.android : labels.desktop}</p>
        <button type="button" onClick={() => setShowHelp(false)} className="mt-2 font-semibold text-teal-dark underline">
          {labels.close}
        </button>
      </div>
    </div>
  );
}
