'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Send } from 'lucide-react';
import { announcementRequest, destinations, routes, type Audience, type Destination, type Published } from '@/services/announcements';

const audiences = { ALL: 'All students', BEFORE: 'Before A/L', AFTER: 'After A/L' };
const languages = [['', 'English'], ['Ta', 'தமிழ்'], ['Si', 'සිංහල']] as const;
const field = 'block w-full mt-1 rounded-xl bg-white border border-[#97ad9d] px-3 py-3 font-normal text-base';
const panel = 'rounded-2xl border border-[#d3d5b9] bg-[#fffbf0] p-4 sm:p-6';
const blank = { title: '', body: '', titleTa: '', bodyTa: '', titleSi: '', bodySi: '' };
const key = ['admin', 'announcements'];
type Announcement = Published & { audience: Audience };

export default function AnnouncementsPage() {
  const client = useQueryClient();
  const [audience, setAudience] = useState<Audience>('ALL');
  const [destination, setDestination] = useState<Destination>('NONE');
  const [draft, setDraft] = useState(blank);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const list = useQuery({ queryKey: key, queryFn: () => announcementRequest<Announcement[]>('/admin/announcements') });

  async function save(id?: string) {
    if (busy || (!id && !preview)) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (id) {
        await announcementRequest('/admin/announcements/' + id, 'DELETE');
        setMessage('Announcement withdrawn.');
      } else {
        await announcementRequest('/admin/announcements', 'POST', { id: preview, ...draft, audience, destination });
        setDraft(blank);
        setPreview('');
        setMessage('Announcement published.');
      }
      await client.invalidateQueries({ queryKey: key });
    } catch {
      setError('Could not save this change. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="mx-auto max-w-5xl space-y-5 pb-12 text-[#05291f]">
    <h1 className="flex items-center gap-3 text-2xl font-bold"><Bell />Announcements</h1>
    <p>Publish a message to the student notification bell. English is used when a translation is missing.</p>
    {message && <p role="status" className="rounded-xl bg-[#e2f3dc] p-3">{message}</p>}
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_1fr]">
      <form className={panel + ' space-y-4'} onSubmit={event => {
        event.preventDefault();
        if (preview) { void save(); return; }
        setMessage('');
        setError('');
        if (!draft.title.trim() || !draft.body.trim() || languages.some(([suffix]) =>
          Boolean(draft[`title${suffix}`].trim()) !== Boolean(draft[`body${suffix}`].trim()))) {
          setError('Enter both a title and a message for each language you use.');
          return;
        }
        setPreview(crypto.randomUUID());
      }}>
        {preview ? <>
          <h2 className="text-lg font-bold">Review before publishing</h2>
          <p>{audiences[audience]} · {destinations[destination]}</p>
          {languages.map(([suffix, name]) => draft[`title${suffix}`].trim() && (
            <div key={name} className="rounded-xl bg-[#eaf3e4] p-4 [overflow-wrap:anywhere]">
              <small>{name}</small>
              <h3 className="font-bold">{draft[`title${suffix}`]}</h3>
              <p className="whitespace-pre-wrap">{draft[`body${suffix}`]}</p>
            </div>
          ))}
          <button type="button" className="underline" disabled={busy} onClick={() => setPreview('')}>Edit message</button>
        </> : <>
          <h2 className="text-lg font-bold">New announcement</h2>
          <label className="block font-semibold">Audience
            <select className={field} value={audience} onChange={e => { setAudience(e.target.value as Audience); setDestination('NONE'); }}>
              {Object.entries(audiences).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="block font-semibold">Open page
            <select className={field} value={destination} onChange={e => setDestination(e.target.value as Destination)}>
              {Object.entries(destinations).filter(([id]) => id === 'NONE' || (audience === 'ALL'
                ? id in routes.BEFORE && id in routes.AFTER : id in routes[audience]))
                .map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          {languages.map(([suffix, name]) => {
            const title = `title${suffix}` as const;
            const body = `body${suffix}` as const;
            const fields = <>
              <label className="block mt-3">{name} title
                <input className={field} maxLength={120} required={!suffix} value={draft[title]}
                  onChange={e => setDraft({ ...draft, [title]: e.target.value })} />
              </label>
              <label className="block mt-3">{name} message
                <textarea className={field} rows={4} maxLength={1000} required={!suffix} value={draft[body]}
                  onChange={e => setDraft({ ...draft, [body]: e.target.value })} />
              </label>
            </>;
            return suffix ? <details key={name}><summary className="cursor-pointer font-semibold">{name} (optional)</summary>{fields}</details>
              : <div key={name}>{fields}</div>;
          })}
        </>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#00452e] p-3 font-semibold text-white disabled:opacity-60">
          <Send className="inline mr-2" size={16} />{preview ? 'Publish announcement' : 'Preview'}
        </button>
      </form>
      <section className={panel}>
        <h2 className="text-lg font-bold mb-3">Published announcements</h2>
        {list.isPending ? 'Loading…' : list.isError ? <button onClick={() => list.refetch()}>Retry loading</button>
          : !list.data.length ? 'No announcements yet.' : list.data.map(item => (
            <article key={item.id} className="border-t border-[#d3d5b9] py-4 [overflow-wrap:anywhere]">
              <small>{audiences[item.audience]} · {new Date(item.published_at).toLocaleDateString()}</small>
              <h3 className="font-bold">{item.title}</h3>
              <p className="whitespace-pre-wrap text-sm">{item.body}</p>
              <button disabled={busy} className="mt-3 text-red-800 underline" onClick={() => {
                if (window.confirm('Remove this announcement from student inboxes?')) void save(item.id);
              }}>Withdraw</button>
            </article>
          ))}
      </section>
    </div>
  </div>;
}
