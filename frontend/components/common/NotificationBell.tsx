'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, ArrowUpRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { announcementRequest, routes, type Notice, type Portal } from '@/services/announcements';

const copy = {
  en: ['Notifications', 'Mark all as read', 'No announcements yet', 'Try again', 'Could not load notifications', 'Could not mark as read', 'Unread', 'Close', 'Loading…'],
  ta: ['அறிவிப்புகள்', 'அனைத்தையும் படித்ததாகக் குறிக்கவும்', 'இன்னும் அறிவிப்புகள் இல்லை', 'மீண்டும் முயலவும்', 'அறிவிப்புகளைப் பெற முடியவில்லை', 'படித்ததாகக் குறிக்க முடியவில்லை', 'படிக்காதவை', 'மூடு', 'ஏற்றப்படுகிறது…'],
  si: ['දැනුම්දීම්', 'සියල්ල කියවූ ලෙස සලකන්න', 'තවම නිවේදන නැත', 'නැවත උත්සාහ කරන්න', 'දැනුම්දීම් ලබාගත නොහැක', 'කියවූ ලෙස සලකුණු කළ නොහැක', 'නොකියවූ', 'වසන්න', 'පූරණය වෙමින්…'],
};

export function NotificationBell({ userId, portal }: { userId: string; portal: Portal }) {
  const { i18n } = useTranslation();
  const lang = i18n.language.split('-')[0];
  const [title, markAll, empty, retry, loadError, readError, unread, close, loading] =
    copy[lang === 'ta' || lang === 'si' ? lang : 'en'];
  const router = useRouter();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const key = ['notifications', userId, portal];
  const feed = useQuery({
    queryKey: key,
    queryFn: () => announcementRequest<Notice[]>('/user/notifications?portal=' + portal),
    staleTime: 30000, refetchInterval: 60000, retry: false,
  });
  const items = feed.data ?? [];
  const ids = items.filter(item => !item.read_at).map(item => item.id);
  const read = useMutation({
    mutationFn: (ids: string[]) => announcementRequest<void>('/user/notifications/read?portal=' + portal, 'POST', { ids }),
    onSuccess: (_, marked) => {
      const seen = new Set(marked);
      client.setQueryData<Notice[]>(key, previous => previous?.map(item =>
        seen.has(item.id) ? { ...item, read_at: new Date().toISOString() } : item));
      void client.invalidateQueries({ queryKey: ['notifications', userId] });
    },
  });

  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div ref={container} className="relative" onKeyDown={e => { if (e.key === 'Escape') dismiss(); }}>
      <button ref={trigger} type="button" aria-label={title} aria-expanded={open}
        className="relative grid size-11 place-items-center rounded-xl text-(--pine) hover:bg-[#ffedb5]"
        onClick={() => { if (!open) void feed.refetch(); setOpen(!open); }}>
        <Bell size={20} aria-hidden="true" />
        {ids.length > 0 && <span className="absolute right-0 top-0 rounded-full bg-[#ffc130] px-1.5 text-xs font-bold text-[#05291f]">
          <span className="sr-only">{unread} </span>{ids.length}
        </span>}
      </button>
      {open && (
        <section aria-label={title} className="fixed inset-x-3 top-[4.5rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 overflow-hidden rounded-2xl border border-[#c9c9a6] bg-[#fffaf0] text-[#05291f] shadow-xl">
          <div className="flex items-center justify-between px-4 pt-2">
            <h2 className="font-bold">{title} ({ids.length})</h2>
            <button aria-label={close} className="grid size-11 place-items-center" onClick={dismiss}><X size={18} /></button>
          </div>
          {ids.length > 0 && <button className="px-4 pb-3 text-left text-sm font-semibold underline" disabled={read.isPending}
            onClick={() => read.mutate(ids)}>{markAll}</button>}
          {read.isError && <p role="alert" className="px-4 pb-3 text-sm text-red-800">{readError}</p>}
          <div className="max-h-[min(55dvh,25rem)] overflow-y-auto overscroll-contain text-sm">
            {feed.isError ? <p role="alert" className="p-4">{loadError} <button className="underline" onClick={() => void feed.refetch()}>{retry}</button></p>
              : !items.length && <p className="p-4">{feed.isPending ? loading : empty}</p>}
            {items.map(item => {
              const href = routes[portal][item.destination];
              const heading = (lang === 'ta' ? item.title_ta : lang === 'si' ? item.title_si : '') || item.title;
              const body = (lang === 'ta' ? item.body_ta : lang === 'si' ? item.body_si : '') || item.body;
              return <button key={item.id} disabled={read.isPending}
                className={`block w-full border-t border-[#e0dbc3] p-4 text-left [overflow-wrap:anywhere] hover:bg-[#ffedb5] ${item.read_at ? '' : 'bg-[#eef5e6]'}`}
                onClick={async () => {
                  if (!item.read_at) {
                    try { await read.mutateAsync([item.id]); } catch { return; }
                  }
                  if (href) { dismiss(); router.push(href); }
                }}>
                <strong>{heading}</strong> {href && <ArrowUpRight size={16} className="inline" />}
                <span className="my-1 block whitespace-pre-wrap leading-relaxed">{body}</span>
                <span className="text-xs text-[#425c50]">{!item.read_at && unread + ' · '}
                  {new Date(item.published_at).toLocaleDateString(i18n.language)}</span>
              </button>;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
