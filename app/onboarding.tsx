import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Segmented, T } from '../components/ui';
import { BigNumberInput, Field, Input, OptionCard } from '../components/forms';
import { CalorieRing } from '../components/charts';
import { colors, radius, spacing } from '../lib/theme';
import { useApp, currentYear } from '../lib/store';
import { DEFAULT_PROFILE } from '../lib/db/profile';
import {
  ACTIVITY_DESCRIPTIONS,
  ACTIVITY_LABELS,
  DEFAULT_MACRO_SPLIT,
  ftInToCm,
  kgToLb,
  lbToKg,
  macroGrams,
  recommendedCalories,
} from '../lib/nutrition/calculations';
import { fmtInt } from '../lib/format';
import type { ActivityLevel, GoalType, Sex, Units, UserProfile } from '../lib/types';

const STEPS = ['goal', 'activity', 'about', 'body', 'rate', 'summary'] as const;
type Step = (typeof STEPS)[number];

const GOALS: { value: GoalType; title: string; emoji: string }[] = [
  { value: 'lose', title: 'Lose weight', emoji: '📉' },
  { value: 'maintain', title: 'Maintain weight', emoji: '⚖️' },
  { value: 'gain', title: 'Gain weight', emoji: '📈' },
];

const ACTIVITIES: ActivityLevel[] = ['not_very_active', 'lightly_active', 'active', 'very_active'];

// Weekly rate choices in lb and their kg equivalents.
const RATES_LB = [0.5, 1, 1.5, 2];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { setProfile } = useApp();

  const [stepIndex, setStepIndex] = useState(0);
  const step: Step = STEPS[stepIndex];

  // Draft fields
  const [goalType, setGoalType] = useState<GoalType>('lose');
  const [activity, setActivity] = useState<ActivityLevel>('lightly_active');
  const [sex, setSex] = useState<Sex>('female');
  const [birthYear, setBirthYear] = useState('1995');
  const [units, setUnits] = useState<Units>('imperial');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('7');
  const [heightCm, setHeightCm] = useState('170');
  const [weight, setWeight] = useState('150'); // lb or kg per units
  const [goalWeight, setGoalWeight] = useState('135');
  const [weeklyRateLb, setWeeklyRateLb] = useState(1);

  const heightInCm = useMemo(() => {
    if (units === 'metric') return parseFloat(heightCm) || 0;
    return ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0);
  }, [units, heightCm, heightFt, heightIn]);

  const weightKg = useMemo(() => {
    const w = parseFloat(weight) || 0;
    return units === 'metric' ? w : lbToKg(w);
  }, [weight, units]);

  const goalWeightKg = useMemo(() => {
    const w = parseFloat(goalWeight) || 0;
    return units === 'metric' ? w : lbToKg(w);
  }, [goalWeight, units]);

  const weeklyRateKg = useMemo(
    () => (goalType === 'maintain' ? 0 : lbToKg(weeklyRateLb)),
    [goalType, weeklyRateLb],
  );

  const draftProfile: UserProfile = useMemo(() => {
    const base: UserProfile = {
      ...DEFAULT_PROFILE,
      sex,
      birthYear: parseInt(birthYear) || 1995,
      heightCm: heightInCm,
      weightKg,
      goalWeightKg: goalType === 'maintain' ? weightKg : goalWeightKg,
      activityLevel: activity,
      goalType,
      weeklyRateKg,
      units,
      macroSplit: { ...DEFAULT_MACRO_SPLIT },
      onboarded: true,
    };
    base.calorieGoal = recommendedCalories(base, currentYear());
    return base;
  }, [
    sex, birthYear, heightInCm, weightKg, goalWeightKg, activity, goalType, weeklyRateKg, units,
  ]);

  const macros = macroGrams(draftProfile.calorieGoal, draftProfile.macroSplit);

  const canAdvance = (): boolean => {
    switch (step) {
      case 'about':
        return (parseInt(birthYear) || 0) >= 1900 && (parseInt(birthYear) || 0) <= currentYear() - 13;
      case 'body':
        return heightInCm > 50 && weightKg > 20;
      case 'rate':
        return goalType === 'maintain' || goalWeightKg > 20;
      default:
        return true;
    }
  };

  const next = () => {
    if (stepIndex < STEPS.length - 1) setStepIndex((i) => i + 1);
  };
  const back = () => {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  };

  const finish = async () => {
    await setProfile(draftProfile);
    router.replace('/(tabs)');
  };

  const progress = (stepIndex + 1) / STEPS.length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Progress bar */}
      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {stepIndex + 1}/{STEPS.length}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'goal' && (
            <>
              <StepHeader title="What's your goal?" subtitle="We'll tailor your daily calories to match." />
              {GOALS.map((g) => (
                <OptionCard
                  key={g.value}
                  emoji={g.emoji}
                  title={g.title}
                  selected={goalType === g.value}
                  onPress={() => setGoalType(g.value)}
                />
              ))}
            </>
          )}

          {step === 'activity' && (
            <>
              <StepHeader title="How active are you?" subtitle="Not counting exercise — just daily life." />
              {ACTIVITIES.map((a) => (
                <OptionCard
                  key={a}
                  title={ACTIVITY_LABELS[a]}
                  subtitle={ACTIVITY_DESCRIPTIONS[a]}
                  selected={activity === a}
                  onPress={() => setActivity(a)}
                />
              ))}
            </>
          )}

          {step === 'about' && (
            <>
              <StepHeader title="About you" subtitle="Used to estimate your energy needs." />
              <Field label="Sex">
                <Segmented
                  value={sex}
                  onChange={setSex}
                  options={[
                    { label: 'Female', value: 'female' },
                    { label: 'Male', value: 'male' },
                  ]}
                />
              </Field>
              <Field label="Year of birth" hint="You must be at least 13.">
                <Input
                  keyboardType="number-pad"
                  value={birthYear}
                  onChangeText={setBirthYear}
                  maxLength={4}
                  placeholder="1995"
                />
              </Field>
            </>
          )}

          {step === 'body' && (
            <>
              <StepHeader title="Height & weight" />
              <Field label="Units">
                <Segmented
                  value={units}
                  onChange={setUnits}
                  options={[
                    { label: 'Imperial (lb, ft)', value: 'imperial' },
                    { label: 'Metric (kg, cm)', value: 'metric' },
                  ]}
                />
              </Field>
              <Field label="Height">
                {units === 'imperial' ? (
                  <View style={{ flexDirection: 'row', gap: spacing.md }}>
                    <View style={{ flex: 1 }}>
                      <Input keyboardType="number-pad" value={heightFt} onChangeText={setHeightFt} suffix="ft" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Input keyboardType="number-pad" value={heightIn} onChangeText={setHeightIn} suffix="in" />
                    </View>
                  </View>
                ) : (
                  <Input keyboardType="numeric" value={heightCm} onChangeText={setHeightCm} suffix="cm" />
                )}
              </Field>
              <Field label="Current weight">
                <Input
                  keyboardType="numeric"
                  value={weight}
                  onChangeText={setWeight}
                  suffix={units === 'metric' ? 'kg' : 'lb'}
                />
              </Field>
            </>
          )}

          {step === 'rate' && (
            <>
              {goalType === 'maintain' ? (
                <>
                  <StepHeader title="Maintain your weight" subtitle="We'll set calories to hold steady." />
                  <View style={styles.maintainBox}>
                    <Text style={styles.maintainEmoji}>⚖️</Text>
                    <T variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>
                      Your goal is to stay around your current weight. You can always change this later.
                    </T>
                  </View>
                </>
              ) : (
                <>
                  <StepHeader
                    title={goalType === 'lose' ? 'Goal weight & pace' : 'Goal weight & pace'}
                  />
                  <Field label="Goal weight">
                    <Input
                      keyboardType="numeric"
                      value={goalWeight}
                      onChangeText={setGoalWeight}
                      suffix={units === 'metric' ? 'kg' : 'lb'}
                    />
                  </Field>
                  <Field label={`Weekly ${goalType === 'lose' ? 'loss' : 'gain'}`}>
                    {RATES_LB.map((r) => (
                      <OptionCard
                        key={r}
                        title={`${r} lb per week`}
                        subtitle={
                          r >= 1.5 ? 'Aggressive' : r >= 1 ? 'Steady' : 'Relaxed'
                        }
                        selected={weeklyRateLb === r}
                        onPress={() => setWeeklyRateLb(r)}
                      />
                    ))}
                  </Field>
                </>
              )}
            </>
          )}

          {step === 'summary' && (
            <>
              <StepHeader title="Your daily goal" subtitle="Based on your profile — fully editable later." />
              <View style={styles.summaryRing}>
                <CalorieRing
                  consumed={0}
                  goal={draftProfile.calorieGoal}
                  centerLabel={fmtInt(draftProfile.calorieGoal)}
                  centerSubLabel="cal / day"
                />
              </View>
              <View style={styles.macroSummary}>
                <MacroChip label="Carbs" value={macros.carbsG} color={colors.carbs} pctVal={draftProfile.macroSplit.carbs} />
                <MacroChip label="Fat" value={macros.fatG} color={colors.fat} pctVal={draftProfile.macroSplit.fat} />
                <MacroChip label="Protein" value={macros.proteinG} color={colors.protein} pctVal={draftProfile.macroSplit.protein} />
              </View>
              <Text style={styles.summaryNote}>
                {draftProfile.goalType === 'maintain'
                  ? 'Calories set to maintain your current weight.'
                  : `On track for about ${weeklyRateLb} lb/week. Log food & exercise to stay on target.`}
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer nav */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        {stepIndex > 0 ? (
          <Button title="Back" variant="ghost" onPress={back} style={{ flex: 1 }} />
        ) : (
          <View style={{ flex: 1 }} />
        )}
        {step === 'summary' ? (
          <Button title="Start tracking" onPress={finish} style={{ flex: 2 }} />
        ) : (
          <Button title="Continue" onPress={next} disabled={!canAdvance()} style={{ flex: 2 }} />
        )}
      </View>
    </View>
  );
}

function StepHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <Text style={styles.stepTitle}>{title}</Text>
      {subtitle ? <Text style={styles.stepSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function MacroChip({
  label,
  value,
  color,
  pctVal,
}: {
  label: string;
  value: number;
  color: string;
  pctVal: number;
}) {
  return (
    <View style={styles.macroChip}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text style={styles.macroChipValue}>{value}g</Text>
      <Text style={styles.macroChipLabel}>
        {label} · {pctVal}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
  },
  progressText: {
    ...({ fontSize: 12, fontWeight: '600', color: colors.textSecondary }),
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  stepTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  stepSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  maintainBox: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  maintainEmoji: { fontSize: 48 },
  summaryRing: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  macroSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.md,
  },
  macroChip: {
    alignItems: 'center',
    gap: 4,
  },
  macroDot: { width: 12, height: 12, borderRadius: 6 },
  macroChipValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  macroChipLabel: { fontSize: 12, color: colors.textSecondary },
  summaryNote: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
});
