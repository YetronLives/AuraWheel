import { captureException } from '../lib/monitoring';

type ErrorLike = { message?: string; code?: string; status?: number; name?: string };

const asErrorLike = (error: unknown): ErrorLike =>
  typeof error === 'object' && error !== null ? (error as ErrorLike) : {};

export function isNetworkError(error: unknown): boolean {
  const message = asErrorLike(error).message?.toLowerCase() ?? '';
  return (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('network error') ||
    message.includes('timed out')
  );
}

export function isAuthError(error: unknown): boolean {
  const { status, code, name } = asErrorLike(error);
  return status === 401 || code === 'PGRST301' || name === 'AuthApiError';
}

export function isPermissionError(error: unknown): boolean {
  const { code, status } = asErrorLike(error);
  return code === '42501' || status === 403;
}

// A message that is safe and useful to show to the person using the app.
export function errorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (isNetworkError(error)) return "You're offline. Check your connection and try again.";
  if (isPermissionError(error)) return "You don't have permission to do that.";
  const { message } = asErrorLike(error);
  if (error instanceof AppError && message) return message;
  return fallback;
}

// Errors whose message was written for people, not developers.
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AppError';
  }
}

// Logs unexpected failures; expected ones (offline, permissions) are skipped.
export function reportError(error: unknown, context?: string): void {
  if (isNetworkError(error) || isPermissionError(error) || error instanceof AppError) {
    if (__DEV__) console.warn(context ? `[${context}]` : '[error]', error);
    return;
  }
  captureException(error, context ? { context } : undefined);
}
