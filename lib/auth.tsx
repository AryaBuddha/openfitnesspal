/**
 * Auth context wrapping Supabase auth. Supports magic-link (email OTP),
 * Google OAuth (full-page redirect), and anonymous guest sign-in. Degrades
 * gracefully to a "not configured" state when Supabase creds are absent, so
 * the app is usable fully offline.
 */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import { runSync } from './sync';

type Result = { error?: string };

interface AuthState {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  isGuest: boolean;
  signInWithMagicLink: (email: string) => Promise<Result>;
  verifyOtp: (email: string, token: string) => Promise<Result>;
  signInWithGoogle: () => Promise<Result>;
  signInAsGuest: () => Promise<Result>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Where Supabase should send the user back to after magic-link / OAuth. */
const redirectTo = () => window.location.origin;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    // `detectSessionInUrl: true` makes the client exchange the ?code= param
    // from magic-link / OAuth redirects automatically on page load.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session) runSync();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) runSync();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const signInWithMagicLink = async (email: string): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: redirectTo() },
    });
    return { error: error?.message };
  };

  const verifyOtp = async (email: string, token: string): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    return { error: error?.message };
  };

  const signInWithGoogle = async (): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    // Full-page redirect: the browser navigates to Google and back, and the
    // session is picked up from the callback URL on reload.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectTo() },
    });
    return { error: error?.message };
  };

  const signInAsGuest = async (): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    const { error } = await supabase.auth.signInAnonymously();
    return { error: error?.message };
  };

  const signOut = async (): Promise<void> => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  };

  const value: AuthState = useMemo(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      isGuest: !!session?.user?.is_anonymous,
      signInWithMagicLink,
      verifyOtp,
      signInWithGoogle,
      signInAsGuest,
      signOut,
    }),
    [loading, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
