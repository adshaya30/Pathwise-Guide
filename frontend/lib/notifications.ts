import React from 'react';
import { toast, type ExternalToast } from 'sonner';

export type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface NotificationAction {
  label: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
}

export interface NotificationOptions extends Omit<ExternalToast, 'action' | 'cancel'> {
  description?: React.ReactNode;
  duration?: number;
  id?: string | number;
  /**
   * If true (default), identical notifications within a short window update or reuse the existing toast ID
   * rather than stacking redundant duplicates. Set to false to allow multiple identical notifications.
   */
  preventDuplicate?: boolean;
  action?: NotificationAction;
  cancel?: NotificationAction;
  onDismiss?: (toast: any) => void;
  onAutoClose?: (toast: any) => void;
}

export interface PromiseMessages<T = any> {
  loading: React.ReactNode;
  success: React.ReactNode | ((data: T) => React.ReactNode);
  error: React.ReactNode | ((error: any) => React.ReactNode);
}

// Memory map to track recent notifications for deduplication throttling (e.g., rapid double-clicks)
const recentToastTimestamps = new Map<string, number>();
const DEDUPE_THROTTLE_MS = 1500;

function computeDedupeKey(type: NotificationType, message: React.ReactNode, description?: React.ReactNode): string {
  const msgStr = typeof message === 'string' ? message : '';
  const descStr = typeof description === 'string' ? description : '';
  return `${type}::${msgStr}::${descStr}`;
}

function shouldThrottle(key: string, now: number): boolean {
  const lastTime = recentToastTimestamps.get(key);
  if (lastTime && now - lastTime < DEDUPE_THROTTLE_MS) {
    return true;
  }
  recentToastTimestamps.set(key, now);
  // Clean up old entries periodically
  if (recentToastTimestamps.size > 100) {
    for (const [k, timestamp] of recentToastTimestamps.entries()) {
      if (now - timestamp > 10000) {
        recentToastTimestamps.delete(k);
      }
    }
  }
  return false;
}

/**
 * Normalizes an unknown error into a clean, human-readable string message.
 */
export function extractErrorMessage(error: unknown, fallback = 'An unexpected error occurred'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error instanceof Error && error.message) {
    // Strip raw JSON or server stack traces if present
    const msg = error.message.trim();
    if (msg.startsWith('{') && msg.endsWith('}')) {
      try {
        const parsed = JSON.parse(msg);
        return parsed.message || parsed.error || fallback;
      } catch {
        return msg;
      }
    }
    return msg;
  }
  if (typeof error === 'object') {
    const obj = error as Record<string, any>;
    if (typeof obj.message === 'string') return obj.message;
    if (typeof obj.error === 'string') return obj.error;
    if (typeof obj.statusText === 'string') return obj.statusText;
  }
  return fallback;
}

/**
 * Core notification trigger using Sonner with built-in deduplication and rich styling.
 */
function triggerNotification(
  type: NotificationType,
  message: React.ReactNode,
  options?: NotificationOptions
): string | number {
  const {
    preventDuplicate = true,
    id: explicitId,
    description,
    duration,
    action,
    cancel,
    ...restOptions
  } = options || {};

  const now = Date.now();
  const dedupeKey = computeDedupeKey(type, message, description);

  // If duplicate prevention is active and user didn't specify an explicit ID,
  // use the dedupeKey as the toast ID so Sonner replaces/updates rather than stacks.
  const toastId = explicitId ?? (preventDuplicate ? dedupeKey : undefined);

  // Throttle rapid repeated triggers of identical content (e.g., spam clicks)
  if (preventDuplicate && !explicitId && shouldThrottle(dedupeKey, now)) {
    // Still ensure the existing toast is refreshed if visible
    if (toastId) {
      toast[type === 'warning' ? 'warning' : type](message, {
        id: toastId,
        description,
        duration,
        action,
        cancel,
        ...restOptions,
      });
      return toastId;
    }
  }

  const sonnerOptions: ExternalToast = {
    id: toastId,
    description,
    duration,
    action,
    cancel,
    ...restOptions,
  };

  switch (type) {
    case 'success':
      return toast.success(message, sonnerOptions);
    case 'error':
      return toast.error(message, sonnerOptions);
    case 'warning':
      return toast.warning(message, sonnerOptions);
    case 'info':
      return toast.info(message, sonnerOptions);
    case 'loading':
      return toast.loading(message, sonnerOptions);
    default:
      return toast(message, sonnerOptions);
  }
}

/**
 * Reusable notification system built on Sonner.
 */
export const notify = {
  /**
   * Display a success notification (green).
   */
  success(message: React.ReactNode, options?: NotificationOptions): string | number {
    return triggerNotification('success', message, options);
  },

  /**
   * Display an error notification (red).
   * Accepts a string, an Error object, or custom React node.
   */
  error(errorOrMessage: unknown, options?: NotificationOptions): string | number {
    const message =
      typeof errorOrMessage === 'string' || React.isValidElement(errorOrMessage)
        ? (errorOrMessage as React.ReactNode)
        : extractErrorMessage(errorOrMessage);

    return triggerNotification('error', message, options);
  },

  /**
   * Display a warning notification (amber).
   */
  warning(message: React.ReactNode, options?: NotificationOptions): string | number {
    return triggerNotification('warning', message, options);
  },

  /**
   * Display an informational notification (blue).
   */
  info(message: React.ReactNode, options?: NotificationOptions): string | number {
    return triggerNotification('info', message, options);
  },

  /**
   * Display a persistent loading notification with spinner.
   */
  loading(message: React.ReactNode, options?: NotificationOptions): string | number {
    return triggerNotification('loading', message, options);
  },

  /**
   * Binds a notification lifecycle to a Promise (loading -> success or error).
   */
  promise<T>(
    promise: Promise<T> | (() => Promise<T>),
    messages: PromiseMessages<T>,
    options?: NotificationOptions
  ): string | number {
    const execPromise = typeof promise === 'function' ? promise() : promise;
    return toast.promise(execPromise, {
      loading: messages.loading,
      success: messages.success,
      error: (err) => {
        if (typeof messages.error === 'function') {
          return messages.error(err);
        }
        return messages.error || extractErrorMessage(err);
      },
      ...options,
    }) as any;
  },

  /**
   * Dismiss a specific notification by ID or dismiss all active notifications.
   */
  dismiss(toastId?: string | number): void {
    if (toastId !== undefined) {
      toast.dismiss(toastId);
    } else {
      toast.dismiss();
    }
  },
};

// Standalone function exports for maximum convenience
export const notifySuccess = notify.success;
export const notifyError = notify.error;
export const notifyWarning = notify.warning;
export const notifyInfo = notify.info;
export const notifyLoading = notify.loading;
export const notifyPromise = notify.promise;
export const dismissNotification = notify.dismiss;

export default notify;
