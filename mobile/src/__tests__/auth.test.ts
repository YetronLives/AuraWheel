import { handleAuthDeepLink, onBeforeSignOut, signIn, signOut, signUp } from '../api/auth';
import { AppError } from '../api/errors';
import { supabase } from '../api/supabase';
import { useSessionStore } from '../store';

jest.mock('../api/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      setSession: jest.fn(),
      exchangeCodeForSession: jest.fn(),
    },
  },
}));
jest.mock('../lib/monitoring', () => ({ captureException: jest.fn() }));
jest.mock('expo-linking', () => ({
  createURL: (path: string) => `campaura://${path}`,
  getInitialURL: jest.fn(),
  addEventListener: jest.fn(),
}));

const auth = supabase.auth as unknown as Record<string, jest.Mock>;

beforeEach(() => {
  jest.clearAllMocks();
  useSessionStore.setState({ passwordRecovery: false });
});

describe('signIn', () => {
  it('normalizes the email before signing in', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    await signIn('  Jordan@Students.Kennesaw.EDU ', 'secret123');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'jordan@students.kennesaw.edu',
      password: 'secret123',
    });
  });

  it('turns auth errors into messages people can act on', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials', status: 400 } });
    await expect(signIn('a@b.edu', 'wrong')).rejects.toEqual(new AppError('Email or password is incorrect.'));

    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Email not confirmed', status: 400 } });
    await expect(signIn('a@b.edu', 'pw')).rejects.toThrow(/confirm your email/);

    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Request rate limit reached', status: 429 } });
    await expect(signIn('a@b.edu', 'pw')).rejects.toThrow(/Too many attempts/);
  });
});

describe('signUp', () => {
  it('asks for email confirmation when no session comes back', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    await expect(signUp({ name: ' Jordan ', email: 'Jordan@KSU.edu', password: 'secret123' })).resolves.toEqual({
      needsConfirmation: true,
    });
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'jordan@ksu.edu',
      password: 'secret123',
      options: { data: { name: 'Jordan' }, emailRedirectTo: 'campaura://auth/confirmed' },
    });
  });
});

describe('signOut', () => {
  it('runs cleanup tasks and still signs out locally when the server is unreachable', async () => {
    const cleanup = jest.fn().mockResolvedValue(undefined);
    const failingCleanup = jest.fn().mockRejectedValue(new Error('offline'));
    onBeforeSignOut(cleanup);
    onBeforeSignOut(failingCleanup);
    auth.signOut.mockResolvedValueOnce({ error: { message: 'Network request failed' } }).mockResolvedValueOnce({ error: null });

    await signOut();

    expect(cleanup).toHaveBeenCalled();
    expect(failingCleanup).toHaveBeenCalled();
    expect(auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' });
  });
});

describe('handleAuthDeepLink', () => {
  it('opens a password reset link and switches to the new-password screen', async () => {
    auth.setSession.mockResolvedValue({ error: null });
    const handled = await handleAuthDeepLink(
      'campaura://auth/reset-password#access_token=at&refresh_token=rt&type=recovery'
    );
    expect(handled).toBe(true);
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: 'at', refresh_token: 'rt' });
    expect(useSessionStore.getState().passwordRecovery).toBe(true);
  });

  it('exchanges a one-time code from an email confirmation link', async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: null });
    await expect(handleAuthDeepLink('campaura://auth/confirmed?code=abc123')).resolves.toBe(true);
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('abc123');
    expect(useSessionStore.getState().passwordRecovery).toBe(false);
  });

  it('reports expired links in plain words', async () => {
    await expect(
      handleAuthDeepLink('campaura://auth/confirmed#error=access_denied&error_description=Email+link+is+invalid+or+has+expired')
    ).rejects.toEqual(new AppError('Email link is invalid or has expired'));
  });

  it('ignores links that are not auth links', async () => {
    await expect(handleAuthDeepLink('campaura://events')).resolves.toBe(false);
    expect(auth.setSession).not.toHaveBeenCalled();
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });
});
