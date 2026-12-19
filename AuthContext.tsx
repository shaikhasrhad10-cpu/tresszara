import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type AuthResult = { error: string | null };

type AuthValue = {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string, captchaToken?: string) => Promise<AuthResult>;
  signUp: (email: string, password: string, captchaToken?: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string, captchaToken?: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string, captchaToken?: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } });
    return { error: error ? formatAuthError(error.message, 'sign-in') : null };
  };

  const signUp = async (email: string, password: string, captchaToken?: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signUp({ email, password, options: { captchaToken } });
    return { error: error ? formatAuthError(error.message, 'sign-up') : null };
  };

  const requestPasswordReset = async (email: string, captchaToken?: string): Promise<AuthResult> => {
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo, captchaToken });
    return { error: error ? formatAuthError(error.message, 'password-reset') : null };
  };

  const updatePassword = async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error ? formatAuthError(error.message, 'password-update') : null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signUp, requestPasswordReset, updatePassword, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}

function formatAuthError(message: string, action: 'sign-in' | 'sign-up' | 'password-reset' | 'password-update'): string {
  const normalized = message.toLowerCase();

  if (normalized.includes('already registered') || normalized.includes('already been registered')) {
    return 'An account already exists for this email. Switch to sign in.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Confirm your email address first, then sign in again.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many')) {
    return 'Too many attempts were made. Please wait a few minutes and try again.';
  }
  if (normalized.includes('signups') && normalized.includes('disabled')) {
    return 'New account creation is disabled in Supabase. Enable email signups, or ask the store owner to create this account.';
  }
  if (normalized.includes('password') && (normalized.includes('short') || normalized.includes('6 characters'))) {
    return 'Choose a password with at least 6 characters.';
  }
  if (normalized.includes('invalid') && normalized.includes('email')) {
    return 'Enter a valid email address.';
  }
  if (action === 'password-reset') {
    return 'We could not send the reset email. Please check the address and try again.';
  }
  if (action === 'password-update') {
    return 'We could not update your password. Please request a new reset link and try again.';
  }
  if (action === 'sign-in') {
    return 'The email or password is incorrect.';
  }
  return 'The store account could not be created. Check the email and password, then try again.';
}
