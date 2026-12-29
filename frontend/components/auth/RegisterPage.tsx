'use client';
import { AuthLayout } from './AuthLayout';
import { useTranslation } from 'react-i18next';

import React, { useState, useEffect } from 'react';
import { Mail, Lock, ArrowLeft, AlignLeft, CheckCircle2, ArrowRight, Loader2, ShieldCheck, RotateCcw } from 'lucide-react';
import { Link, useNavigate, useLocation } from '@/lib/routerCompat';
import { InputField } from '@/components/InputField';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { authApiService, RegistrationConflictError } from '@/services/authApiService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyOtp, resendOtp } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const visibleSteps = verificationRequired ? [1, 2, 3] : [1, 3];

  const searchParams = new URLSearchParams(location.search);
  const redirectQuery = searchParams.get('redirect');
  const loginLink = redirectQuery ? `/login?redirect=${encodeURIComponent(redirectQuery)}` : '/login';
  
  // Step 1 State: Account Creation
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  // Step 2 State: 6-Digit OTP Verification
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);

  // Education stage and sign-in progress
  const [conflictEmail, setConflictEmail] = useState<string | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);
  const [openingStage, setOpeningStage] = useState<'ol' | 'al' | null>(null);

  // Countdown timer for OTP resend in Step 2
  useEffect(() => {
    if (step === 2 && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [step, countdown]);

  // Validation function for Step 1 inline errors
  const validateStep1 = (): boolean => {
    const errors: FieldErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Email check
    if (!email.trim()) {
      errors.email = t('authUi.k19');
    } else if (!emailRegex.test(email.trim())) {
      errors.email = t('authUi.k20');
    }

    // Password check
    if (!password) {
      errors.password = t('authUi.k21');
    } else if (password.length < 8 || password.length > 128) {
      errors.password = 'Password must contain 8 to 128 characters';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle Step 1 Submission -> Register and move to Step 2
  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictEmail(null);
    if (!validateStep1()) return;

    try {
      setIsLoading(true);
      setFieldErrors({});

      const result = await authApiService.register(email, password);
      // The backend decides whether email verification is required.
      // Older backends without the flag still require OTP.
      const requiresOtp = result.verificationRequired !== false;
      setVerificationRequired(requiresOtp);
      if (!requiresOtp) {
        toast.success('Account created successfully!');
        setStep(3);
        return;
      }
      toast.info('Verification code sent to your email!');

      // Move to Step 2: OTP Verification
      setCountdown(60);
      setCanResend(false);
      setOtpError(null);
      setStep(2);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      
      if (err instanceof RegistrationConflictError) {
        setConflictEmail(email);
        setFieldErrors({ email: err.message });
      } else {
        toast.error(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: OTP Digit input change handler
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setOtpError(null);

    // Auto-focus next box
    if (value && index < 5) {
      const nextInput = document.getElementById(`step2-otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  // Step 2: Backspace keyboard handler
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`step2-otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  // Handle Step 2: Verify OTP
  const handleStep2Verify = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      // Notification Strategy: Wrong/incomplete OTP -> Inline error
      setOtpError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      setIsLoading(true);
      setOtpError(null);

      await verifyOtp(email, fullOtp, 'EMAIL_VERIFICATION');

      // Move to Step 3: Education Stage
      setStep(3);
    } catch (err: unknown) {
      // Notification Strategy: Wrong/expired OTP -> Inline error + resend option
      setOtpError(err instanceof Error ? err.message : 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Resend OTP
  const handleResendOtp = async () => {
    if (!canResend || !email) return;
    try {
      setOtpError(null);
      await resendOtp(email, 'EMAIL_VERIFICATION');
      setCountdown(60);
      setCanResend(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to resend verification code.');
    }
  };

  // Create a real password-authenticated session using the registration credentials.
  // The selected dashboard is authoritative, even when registration came from another route.
  const openDashboard = async (stage: 'ol' | 'al') => {
    if (isLoading || openingStage) return;
    setOpeningStage(stage);
    setIsLoading(true);
    setStageError(null);
    try {
      await login(email, password);
      try {
        localStorage.setItem('pathwise_education_stage', stage);
        localStorage.setItem('pathwise_has_registered', 'true');
      } catch { /* The server session is sufficient to open the selected dashboard. */ }
      setPassword('');
      toast.success('Welcome to PathWise!');
      navigate(stage === 'al' ? '/after-al/dashboard' : '/before-al/dashboard', { replace: true });
    } catch {
      // The account already exists. Retry sign-in rather than submitting registration again.
      setStageError('Your account is ready, but we could not sign you in. Please select your dashboard again to retry.');
      setOpeningStage(null);
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      {/* Back to Home Button */}
      <Link 
        to="/" 
        className="absolute top-6 left-6 flex items-center gap-2 text-secondary hover:text-text-main text-sm font-medium transition-colors"
      >
        <ArrowLeft size={16} />
        {t('authUi.k0')}
      </Link>

      <div className="w-full max-w-[460px] flex flex-col">
        {/* Show only the steps applicable to this registration. */}
        <div className="mb-6">
          <div className="flex justify-between items-center text-xs font-medium text-slate-500 mb-2 font-mono">
            <span>Step {visibleSteps.indexOf(step) + 1} of {visibleSteps.length}</span>
            <span>
              {step === 1
                ? 'Account'
                : step === 2
                ? 'Verification'
                : 'Education stage'}
            </span>
          </div>
          <div className={`grid gap-2 ${verificationRequired ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {visibleSteps.map(segment => (
              <div key={segment} className={`h-1.5 rounded-full transition-colors ${step >= segment ? 'bg-deep-blue' : 'bg-slate-200'}`} />
            ))}
          </div>
        </div>

        {/* STEP 1: ACCOUNT CREATION */}
        {step === 1 && (
          <>
            <div className="mb-8">
              <h1 className="text-3xl md:text-[2rem] font-bold text-text-main mb-2 tracking-tight font-heading">
                {t('authUi.k26')}
              </h1>
              <p className="text-secondary text-[15px]">
                Already using PathWise?{' '}
                <Link to={loginLink} className="text-deep-blue font-semibold hover:underline">
                  {t('authUi.k10')}
                </Link>
              </p>
            </div>

            <form onSubmit={handleStep1Submit} className="flex flex-col gap-4" noValidate>
              <InputField
                label={t('authUi.k6')}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setConflictEmail(null);
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                }}
                icon={<Mail size={18} />}
                error={fieldErrors.email}
                required
              />
              {conflictEmail === email && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-(--pine)">
                  <Link to="/login" className="underline underline-offset-4">Sign in</Link>
                  <Link to="/forgot-password" className="underline underline-offset-4">Forgot password?</Link>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <InputField
                  label={t('authUi.k7')}
                  type="password"
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                  }}
                  icon={<Lock size={18} />}
                  showPasswordToggle
                  error={fieldErrors.password}
                  required
                />
                <PasswordStrengthIndicator password={password} />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 bg-deep-blue hover:bg-deep-blue-hover disabled:opacity-70 text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-[0.99] mt-2 flex items-center justify-center gap-2 text-[15px] cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{t('authUi.k43')}</span>
                  </>
                ) : (
                  <span>{t('authUi.k30')}</span>
                )}
              </button>
            </form>

            <p className="text-center text-xs text-secondary mt-6 leading-relaxed">
              By continuing, you agree to PathWise's{' '}
              <Link to="/" className="text-deep-blue font-medium hover:underline">
                Terms
              </Link>{' '}
              and{' '}
              <Link to="/" className="text-deep-blue font-medium hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </>
        )}

        {/* STEP 2: 6-DIGIT OTP VERIFICATION */}
        {step === 2 && (
          <form onSubmit={handleStep2Verify} className="flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-deep-blue/10 text-deep-blue flex items-center justify-center mb-5">
              <ShieldCheck size={28} />
            </div>

            <h1 className="text-2xl md:text-[1.75rem] font-bold text-text-main mb-2 tracking-tight text-center font-heading">
              {t('authUi.k31')}
            </h1>
            <p className="text-secondary text-sm text-center mb-6 max-w-sm">
              We sent a 6-digit verification code to{' '}
              <strong className="text-text-main font-semibold">{email}</strong>.
            </p>

            {/* 6 Digit Input Boxes */}
            <div className="flex justify-between gap-2.5 w-full mb-3">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  id={`step2-otp-input-${idx}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={`w-12 min-w-0 h-14 text-center text-2xl font-bold text-text-main bg-white border rounded-xl focus:outline-none transition-all shadow-xs ${
                    otpError
                      ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                      : 'border-slate-200 focus:ring-2 focus:ring-deep-blue focus:border-deep-blue'
                  }`}
                />
              ))}
            </div>

            {/* Inline Error for Wrong/Expired OTP */}
            {otpError && (
              <div className="w-full mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-2 animate-in fade-in">
                <span>{otpError}</span>
                {canResend && (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-red-800 font-bold hover:underline shrink-0 flex items-center gap-1 text-[11px]"
                  >
                    <RotateCcw size={12} />
                    Resend
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 bg-deep-blue hover:bg-deep-blue-hover disabled:opacity-70 text-white font-semibold rounded-xl shadow-md shadow-deep-blue/20 transition-all active:scale-[0.99] flex items-center justify-center gap-2 text-[15px] mt-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <span>{t('authUi.k44')}</span>
              )}
            </button>

            {/* Resend Section */}
            <div className="mt-6 flex flex-col items-center gap-1.5 text-sm text-secondary">
              <p>Didn't receive the code?</p>
              {canResend ? (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="text-deep-blue font-semibold hover:underline flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  {t('authUi.k32')}
                </button>
              ) : (
                <span className="text-slate-500 font-normal">
                  Resend code in <strong className="text-text-main font-semibold">{countdown}s</strong>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="mt-6 text-sm font-semibold text-secondary hover:text-text-main transition-colors text-center py-1 cursor-pointer"
            >
              ← Back
            </button>
          </form>
        )}

        {/* EDUCATION STAGE: click a dashboard to open it directly. */}
        {step === 3 && (
          <div className="flex flex-col">
            <div className="mb-8">
              <h1 className="text-3xl md:text-[2rem] font-bold text-text-main mb-2 tracking-tight font-heading">
                Choose your dashboard
              </h1>
              <p className="text-secondary text-[15px] leading-relaxed">
                Select your education stage to get started.
              </p>
            </div>

            <div className="flex flex-col gap-3.5" aria-busy={isLoading}>
              {([
                { stage: 'ol', Icon: AlignLeft, title: 'Before A/L (O/L Completed)', description: 'Explore A/L streams, subjects and combinations' },
                { stage: 'al', Icon: CheckCircle2, title: 'After A/L (A/L Completed)', description: 'Check university eligibility with your results' },
              ] as const).map(({ stage, Icon, title, description }) => (
                <button
                  key={stage}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void openDashboard(stage)}
                  className="w-full text-left p-4 md:p-5 rounded-2xl border border-slate-200 bg-white transition-all flex items-center justify-between gap-4 hover:border-deep-blue hover:bg-emerald-50/30 focus-visible:outline-2 focus-visible:outline-deep-blue disabled:opacity-70 disabled:cursor-wait"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-deep-blue flex items-center justify-center shrink-0">
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-text-main leading-tight mb-0.5">{title}</h3>
                      <p className="text-xs md:text-sm text-secondary leading-snug">{description}</p>
                    </div>
                  </div>
                  {openingStage === stage
                    ? <Loader2 size={20} className="shrink-0 animate-spin text-deep-blue" aria-hidden="true" />
                    : <ArrowRight size={20} className="shrink-0 text-deep-blue" aria-hidden="true" />}
                </button>
              ))}
            </div>

            {openingStage && (
              <p role="status" className="text-sm text-secondary mt-4 text-center">Opening your dashboard…</p>
            )}
            {stageError && (
              <p role="alert" className="text-sm text-red-700 mt-4">{stageError}</p>
            )}
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
