'use client';

import { useTranslation } from 'react-i18next';
import type { FC } from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

export type EligibilityStatus = 'Eligible' | 'Needs review' | 'Not eligible';

interface EligibilityBadgeProps {
  status?: string | null;
  size?: 'sm' | 'md';
  showIcon?: boolean;
}

export const EligibilityBadge: FC<EligibilityBadgeProps> = ({ status, size = 'md', showIcon = true }) => {
  const { t } = useTranslation();
  if (!status) return null;

  const normalized = status.trim().toLowerCase();
  const isSm = size === 'sm';
  const iconSizeClass = isSm ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const paddingClass = isSm ? 'px-2.5 py-0.5 text-[11px]' : 'px-3.5 py-1 text-xs';

  if (normalized === 'eligible') {
    return (
      <span
        title="Eligible: Z-Score ≥ Cutoff, A/L prerequisites & O/L requirements met"
        style={{
          backgroundColor: '#DCFCE7',
          color: '#166534',
          borderColor: '#16A34A33',
        }}
        className={`inline-flex items-center gap-1.5 rounded-full font-bold border shadow-2xs whitespace-nowrap ${paddingClass}`}
      >
        {showIcon && <CheckCircle2 className={`${iconSizeClass} text-[#16A34A] flex-shrink-0`} />}
        <span>{t('eligibility.eligibleTag')}</span>
      </span>
    );
  }

  if (normalized === 'needs review' || normalized === 'needs_review' || normalized === 'needs aptitude' || normalized === 'needs_aptitude') {
    return (
      <span
        title="Needs Aptitude: Meets Z-Score & academic criteria; requires passing University Aptitude Test"
        style={{
          backgroundColor: '#FEF9C3',
          color: '#854D0E',
          borderColor: '#EAB30844',
        }}
        className={`inline-flex items-center gap-1.5 rounded-full font-bold border shadow-2xs whitespace-nowrap ${paddingClass}`}
      >
        {showIcon && <AlertTriangle className={`${iconSizeClass} text-[#EAB308] flex-shrink-0`} />}
        <span>{t('eligibility.needsAptitudeTag')}</span>
      </span>
    );
  }

  if (normalized === 'not eligible' || normalized === 'not_eligible') {
    return (
      <span
        title="Not eligible: Z-Score below cutoff or minimum A/L / O/L criteria not met"
        style={{
          backgroundColor: '#FEE2E2',
          color: '#991B1B',
          borderColor: '#DC262633',
        }}
        className={`inline-flex items-center gap-1.5 rounded-full font-bold border shadow-2xs whitespace-nowrap ${paddingClass}`}
      >
        {showIcon && <XCircle className={`${iconSizeClass} text-[#DC2626] flex-shrink-0`} />}
        <span>{t('eligibility.notEligibleTag')}</span>
      </span>
    );
  }

  return null;
};
