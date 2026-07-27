/**
 * Global app state: the user profile, the currently-selected diary date, and a
 * lightweight "data version" counter that screens watch to re-query after a
 * mutation happens elsewhere in the app.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ActivityIndicator, View } from 'react-native';
import { colors } from './theme';
import type { MacroSplit, UserProfile } from './types';
import { DEFAULT_PROFILE, getProfile, saveProfile } from './db/profile';
import {
  macroGrams,
  recommendedCalories,
  type MacroGoals,
} from './nutrition/calculations';
import { addDays, todayKey } from './format';

export function currentYear(): number {
  return new Date().getFullYear();
}

interface AppState {
  ready: boolean;
  profile: UserProfile;
  /** Merge a patch into the profile and persist it. */
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  /** Replace the whole profile (used by onboarding). */
  setProfile: (profile: UserProfile) => Promise<void>;
  /** Recompute calorie goal from the profile's inputs and persist. */
  recomputeGoals: () => Promise<void>;

  selectedDate: string;
  setSelectedDate: (date: string) => void;
  shiftDate: (days: number) => void;
  goToToday: () => void;

  macroGoals: MacroGoals;

  dataVersion: number;
  bumpData: () => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    let mounted = true;
    getProfile()
      .then((p) => {
        if (mounted) {
          setProfileState(p);
          setReady(true);
        }
      })
      .catch(() => {
        // Never leave the app stuck on a spinner if storage is unavailable.
        if (mounted) {
          setProfileState({ ...DEFAULT_PROFILE });
          setReady(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback(async (next: UserProfile) => {
    setProfileState(next);
    await saveProfile(next);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const base = profile ?? (await getProfile());
      await persist({ ...base, ...patch });
    },
    [profile, persist],
  );

  const setProfile = useCallback(
    async (next: UserProfile) => {
      await persist(next);
    },
    [persist],
  );

  const recomputeGoals = useCallback(async () => {
    const base = profile ?? (await getProfile());
    const calorieGoal = recommendedCalories(base, currentYear());
    await persist({ ...base, calorieGoal });
  }, [profile, persist]);

  const shiftDate = useCallback((days: number) => {
    setSelectedDate((d) => addDays(d, days));
  }, []);

  const goToToday = useCallback(() => setSelectedDate(todayKey()), []);
  const bumpData = useCallback(() => setDataVersion((v) => v + 1), []);

  const macroGoals: MacroGoals = useMemo(() => {
    if (!profile) return { carbsG: 0, proteinG: 0, fatG: 0 };
    const split: MacroSplit = profile.macroSplit;
    return macroGrams(profile.calorieGoal, split);
  }, [profile]);

  const value: AppState | null = useMemo(() => {
    if (!profile) return null;
    return {
      ready,
      profile,
      updateProfile,
      setProfile,
      recomputeGoals,
      selectedDate,
      setSelectedDate,
      shiftDate,
      goToToday,
      macroGoals,
      dataVersion,
      bumpData,
    };
  }, [
    ready,
    profile,
    updateProfile,
    setProfile,
    recomputeGoals,
    selectedDate,
    shiftDate,
    goToToday,
    macroGoals,
    dataVersion,
    bumpData,
  ]);

  if (!value) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
