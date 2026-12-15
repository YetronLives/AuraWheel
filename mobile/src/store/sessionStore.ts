import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

interface SessionState {
  status: SessionStatus;
  session: Session | null;
  // True after opening a password-reset link, until a new password is saved.
  passwordRecovery: boolean;
  setSession: (session: Session | null) => void;
  setPasswordRecovery: (value: boolean) => void;
}

// The session itself is persisted by supabase-js in the device keychain.
export const useSessionStore = create<SessionState>()((set) => ({
  status: 'loading',
  session: null,
  passwordRecovery: false,
  setSession: (session) =>
    set((state) => ({
      session,
      status: session ? 'signedIn' : 'signedOut',
      passwordRecovery: session ? state.passwordRecovery : false,
    })),
  setPasswordRecovery: (passwordRecovery) => set({ passwordRecovery }),
}));

export const useUserId = () => useSessionStore((state) => state.session?.user.id ?? null);
