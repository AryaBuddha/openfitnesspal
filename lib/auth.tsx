/**
 * Auth context wrapping Supabase auth. Supports magic-link (email OTP),
 * Google & Apple OAuth, and anonymous guest sign-in. Degrades gracefully to a
 * "not configured" state when Supabase creds are absent, so the app is usable
 * fully offline.
 */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import { makeRedirectUri } from 'expo-auth-session';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import { runSync } from './sync';

WebBrowser.maybeCompleteAuthSession();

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
  signInWithApple: () => Promise<Result>;
  signInAsGuest: () => Promise<Result>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const redirectTo = makeRedirectUri({ scheme: 'openfitnesspal', path: 'auth-callback' });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session) runSync();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (s && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) runSync();
    });

    // Handle magic-link / OAuth deep links (openfitnesspal://auth-callback?code=…).
    const handleUrl = async (url: string | null) => {
      if (!url || !supabase) return;
      try {
        const { queryParams } = Linking.parse(url);
        const code = queryParams?.code;
        if (typeof code === 'string') await supabase.auth.exchangeCodeForSession(code);
      } catch {
        // ignore malformed callback URLs
      }
    };
    Linking.getInitialURL().then(handleUrl);
    const linkSub = Linking.addEventListener('url', ({ url }) => handleUrl(url));

    return () => {
      sub.subscription.unsubscribe();
      linkSub.remove();
    };
  }, []);

  const signInWithMagicLink = async (email: string): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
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
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data?.url) return { error: error?.message ?? 'Could not start Google sign-in.' };
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return { error: 'Sign-in cancelled.' };
      const url = new URL(res.url);
      const code = url.searchParams.get('code');
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        return { error: exErr?.message };
      }
      return { error: 'No authorization code returned.' };
    } catch (e: any) {
      return { error: e?.message ?? 'Google sign-in failed.' };
    }
  };

  const signInWithApple = async (): Promise<Result> => {
    if (!supabase) return { error: 'Cloud sync is not configured yet.' };
    if (Platform.OS !== 'ios') return { error: 'Apple sign-in is only available on iOS.' };
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) return { error: 'No Apple identity token.' };
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
      });
      return { error: error?.message };
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return { error: 'Sign-in cancelled.' };
      return { error: e?.message ?? 'Apple sign-in failed.' };
    }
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
      signInWithApple,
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
