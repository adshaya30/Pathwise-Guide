'use client';
import { rememberRecoveryEmail } from './recoveryEmail';
import { AuthLayout } from './AuthLayout';
import { useTranslation } from 'react-i18next';

import React, { useState } from 'react';
import { Mail, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import { Link, useNavigate } from '@/lib/routerCompat';
import { InputField } from '@/components/InputField';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { forgotPassword, isLoading } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      setEmailError(t('authUi.k19'));
      return;
    }
    if (!emailRegex.test(email.trim())) {
      setEmailError(t('authUi.k20'));
      return;
    }

    try {
      setEmailError(null);
      await forgotPassword(email);
      rememberRecoveryEmail(email);
      toast.info('If the account is eligible, check your email for a recovery code.');
      navigate('/reset-password');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to send password reset code.';
      if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('no account')) {
        setEmailError('No account found with this email address.');
      } else {
        toast.error(msg);
      }
    }
  };

  return (
    <AuthLayout>
      <Link
        to="/login"
        className="absolute top-6 left-6 flex items-center gap-2 text-secondary hover:text-text-main text-sm font-medium transition-colors"
      >
        <ArrowLeft size={16} />
        {t('authUi.k1')}
      </Link>

      <div className="w-full max-w-[460px] flex flex-col">
        <div className="w-14 h-14 rounded-2xl bg-deep-blue/10 text-deep-blue flex items-center justify-center mb-6">
          <KeyRound size={28} />
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-text-main mb-2 tracking-tight font-heading">
            {t('authUi.k9')}
          </h1>
          <p className="text-secondary text-[15px]">
            No worries, enter your account email and we'll send you a 6-digit recovery code.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <InputField
            label={t('authUi.k5')}
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="you@example.com"
            icon={<Mail size={18} />}
            error={emailError}
          />

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-deep-blue hover:bg-deep-blue-hover disabled:opacity-70 text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all flex items-center justify-center gap-2 text-sm mt-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>{t('authUi.k35')}</span>
              </>
            ) : (
              t('authUi.k34')
            )}
          </button>
        </form>

        <div className="text-center mt-7">
          <p className="text-sm text-secondary">
            Remembered your password?{' '}
            <Link to="/login" className="text-deep-blue font-semibold hover:underline">
              {t('authUi.k10')}
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
