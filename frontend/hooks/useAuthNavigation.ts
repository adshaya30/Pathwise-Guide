'use client';

import { useNavigate } from '@/lib/routerCompat';
import { useAuth } from '@/context/AuthContext';

/**
 * Checks if the current browser/device has a registered user on PathWise.
 */
export function isUserRegistered(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    localStorage.getItem('pathwise_has_registered') === 'true' ||
    Boolean(localStorage.getItem('pathwise_user')) ||
    Boolean(localStorage.getItem('pathwise_token')) ||
    Boolean(localStorage.getItem('pathwise_remembered_email'))
  );
}

/**
 * Hook providing auth-aware navigation:
 * - If already logged in: navigates directly to target path.
 * - If registered: navigates to /login with target as redirect parameter.
 * - If new / unregistered: navigates to /register with target as redirect parameter.
 */
export function useAuthNavigation() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const navigateWithAuth = (targetPath: string) => {
    if (isAuthenticated) {
      navigate(targetPath);
      return;
    }

    if (isUserRegistered()) {
      navigate(`/login?redirect=${encodeURIComponent(targetPath)}`);
    } else {
      navigate(`/register?redirect=${encodeURIComponent(targetPath)}`);
    }
  };

  return { navigateWithAuth, isRegistered: isUserRegistered() };
}
