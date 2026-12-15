import { useEffect } from 'react';
import { Alert } from 'react-native';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthError } from '@supabase/supabase-js';

import { supabase } from './supabase';
import { queryClient } from './queryClient';
import { AppError, errorMessage, reportError } from './errors';
import { useAppStore, useSessionStore } from '../store';

const authRedirectUrl = (path: string) => Linking.createURL(path);

function toAppError(error: AuthError): AppError {
  const message = error.message.toLowerCase();
  if (message.includes('invalid login credentials')) {
    return new AppError('Email or password is incorrect.');
  }
  if (message.includes('email not confirmed')) {
    return new AppError('Please confirm your email first. Check your inbox for the link we sent.');
  }
  if (message.includes('already registered')) {
    return new AppError('An account with this email already exists. Try signing in instead.');
  }
  if (error.status === 429 || message.includes('rate limit')) {
    return new AppError('Too many attempts. Please wait a minute and try again.');
  }
  return new AppError(error.message);
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
  if (error) throw toAppError(error);
}

export async function signUp(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: normalizeEmail(input.email),
    password: input.password,
    options: {
      data: { name: input.name.trim() },
      emailRedirectTo: authRedirectUrl('auth/confirmed'),
    },
  });
  if (error) throw toAppError(error);
  return { needsConfirmation: !data.session };
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizeEmail(email),
    options: { emailRedirectTo: authRedirectUrl('auth/confirmed') },
  });
  if (error) throw toAppError(error);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(normalizeEmail(email), {
    redirectTo: authRedirectUrl('auth/reset-password'),
  });
  if (error) throw toAppError(error);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw toAppError(error);
  useSessionStore.getState().setPasswordRecovery(false);
}

// Hooks that must run before the session ends (e.g. removing this device's push token).
const signOutTasks: (() => Promise<void>)[] = [];
export function onBeforeSignOut(task: () => Promise<void>): void {
  signOutTasks.push(task);
}

export async function signOut(): Promise<void> {
  await Promise.allSettled(signOutTasks.map((task) => task()));
  const { error } = await supabase.auth.signOut();
  if (error) {
    // Still clear this device even if the server could not be reached.
    await supabase.auth.signOut({ scope: 'local' });
  }
}

function clearUserState(): void {
  queryClient.clear();
  useAppStore.getState().resetForSignOut();
}

// Email confirmation and password reset links open the app with tokens
// (implicit flow, in the URL fragment) or a one-time code (PKCE flow).
export async function handleAuthDeepLink(url: string): Promise<boolean> {
  const [beforeHash, hash = ''] = url.split('#');
  const query = beforeHash.split('?')[1] ?? '';
  const params = new URLSearchParams(hash || query);
  const queryParams = new URLSearchParams(query);

  const description = params.get('error_description') ?? queryParams.get('error_description');
  if (description) throw new AppError(description.replace(/\+/g, ' '));

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const code = queryParams.get('code');
  const isRecovery = params.get('type') === 'recovery' || url.includes('reset-password');

  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw toAppError(error);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw toAppError(error);
  } else {
    return false;
  }

  if (isRecovery) useSessionStore.getState().setPasswordRecovery(true);
  return true;
}

// Restores the saved session, follows auth changes and handles auth links.
export function useAuthBootstrap(): void {
  useEffect(() => {
    // Earlier builds kept a copy of the profile on the device.
    AsyncStorage.removeItem('auth-storage').catch(() => undefined);

    let active = true;
    const { setSession, setPasswordRecovery } = useSessionStore.getState();

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .catch((error) => {
        reportError(error, 'getSession');
        if (active) setSession(null);
      });

    // Keep this callback synchronous: awaiting other auth calls here can deadlock supabase-js.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') clearUserState();
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'INITIAL_SESSION') return;
      setSession(session);
    });

    const handleUrl = (url: string | null) => {
      if (!url) return;
      handleAuthDeepLink(url).catch((error) => {
        Alert.alert('Link problem', errorMessage(error, 'That link is invalid or has expired.'));
      });
    };
    Linking.getInitialURL().then(handleUrl).catch(() => undefined);
    const linkSubscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));

    return () => {
      active = false;
      subscription.unsubscribe();
      linkSubscription.remove();
    };
  }, []);
}
