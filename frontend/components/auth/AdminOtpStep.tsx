'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AdminOtpRequired } from '@/services/authApiService';

interface Props {
  email: string;
  challenge: AdminOtpRequired;
  busy: boolean;
  error: string;
  onSubmit: (code?: string) => Promise<void>;
  onEdit: () => void;
  onBack: () => void;
}

export function AdminOtpStep({ email, challenge, busy, error, onSubmit, onEdit, onBack }: Props) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [now, setNow] = useState(Date.now);
  const input = useRef<HTMLInputElement>(null);
  const remaining = Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000));
  const cooldown = Math.max(0, Math.ceil((challenge.resendAt - now) / 1000));
  const clock = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');

  useEffect(() => {
    setCode('');
    setNow(Date.now());
    input.current?.focus();
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [challenge]);

  useEffect(() => {
    if (error) input.current?.select();
  }, [error]);

  const ready = !busy && remaining > 0 && code.length === 6;
  return (
    <form className="w-full min-w-0 text-center" onSubmit={event => {
      event.preventDefault();
      if (ready) void onSubmit(code);
    }}>
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-[#ffedb5] text-[var(--pine)]">
        <ShieldCheck size={28} aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold mb-3">{t('authUi.k17')}</h1>
      <p className="text-sm leading-relaxed text-secondary" role="status">
        {challenge.sent ? t('authUi.k23') : t('adminOtp.existing')}
        <strong className="block break-all text-text-main">{email}</strong>
      </p>
      {/* A single native input supports mobile OTP autofill, paste and leading zeroes. */}
      <label className="relative grid grid-cols-6 gap-1.5 mt-6 mb-3 cursor-text">
        <input ref={input} aria-label={t('authUi.k18')} aria-invalid={!!error}
          aria-describedby="otp-status" type="text" inputMode="numeric" autoComplete="one-time-code"
          className="peer absolute inset-0 w-full h-full opacity-0 cursor-text"
          value={code} readOnly={busy || !remaining}
          onClick={event => event.currentTarget.select()}
          onChange={event => {
            onEdit();
            setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
          }} />
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} aria-hidden="true"
            className={`pointer-events-none grid h-12 place-items-center rounded-xl border bg-[#fffefa] text-xl font-bold tabular-nums
              ${error ? 'border-red-600' : 'border-[#97ad9d]'}
              ${index === Math.min(code.length, 5) ? 'peer-focus:ring-2 peer-focus:ring-[var(--pine)]' : ''}`}>
            {code[index]}
          </span>
        ))}
      </label>
      <div id="otp-status" className="text-sm mb-5">
        {remaining ? <p>{t('adminOtp.expires')} <strong className="tabular-nums">{clock}</strong></p>
          : <p role="alert" className="text-red-700">{t('adminOtp.expired')}</p>}
        {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      </div>
      <button type="submit" disabled={!ready}
        className="bg-deep-blue rounded-xl w-full min-h-12 px-3 py-2 font-semibold disabled:opacity-60">
        {busy && <Loader2 className="inline animate-spin mr-2" size={18} aria-hidden="true" />}
        {t('adminOtp.verify')}
      </button>
      <button type="button" disabled={busy || cooldown > 0}
        onClick={() => void onSubmit()}
        className="block mx-auto mt-2 min-h-11 text-sm text-[var(--pine)] font-semibold disabled:text-secondary">
        {t('adminOtp.resend')}{cooldown > 0 && ' (' + cooldown + 's)'}
      </button>
      <button type="button" disabled={busy} onClick={onBack} className="min-h-11 text-sm font-medium">
        <ArrowLeft className="inline mr-2" size={16} aria-hidden="true" />{t('adminOtp.back')}
      </button>
    </form>
  );
}
