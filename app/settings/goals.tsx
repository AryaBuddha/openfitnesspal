import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button, Segmented } from '../../components/ui';
import { Field, Input } from '../../components/forms';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { showAlert } from '../../lib/alert';
import { useApp, currentYear } from '../../lib/store';
import {
  ACTIVITY_LABELS,
  lbToKg,
  macroGrams,
  recommendedCalories,
} from '../../lib/nutrition/calculations';
import type { ActivityLevel, GoalType, MacroSplit } from '../../lib/types';

const ACTS: ActivityLevel[] = ['not_very_active', 'lightly_active', 'active', 'very_active'];
const RATES_LB = [0.5, 1, 1.5, 2];

export default function GoalsEditor() {
  const { profile, updateProfile } = useApp();
  const [calorieGoal, setCalorieGoal] = useState(String(profile.calorieGoal));
  const [split, setSplit] = useState<MacroSplit>(profile.macroSplit);
  const [goalType, setGoalType] = useState<GoalType>(profile.goalType);
  const [activity, setActivity] = useState<ActivityLevel>(profile.activityLevel);
  const [weeklyRateLb, setWeeklyRateLb] = useState(
    Math.round((profile.weeklyRateKg / lbToKg(1)) * 2) / 2 || 1,
  );

  const cals = parseInt(calorieGoal) || 0;
  const macros = macroGrams(cals, split);
  const sum = split.carbs + split.protein + split.fat;
  const valid = sum === 100 && cals > 0;

  const adjust = (key: keyof MacroSplit, delta: number) => {
    setSplit((prev) => {
      const next = { ...prev, [key]: Math.max(0, Math.min(100, prev[key] + delta)) };
      return next;
    });
  };

  const recalc = () => {
    const cal = recommendedCalories(
      { ...profile, goalType, activityLevel: activity, weeklyRateKg: lbToKg(weeklyRateLb) },
      currentYear(),
    );
    setCalorieGoal(String(cal));
  };

  const save = async () => {
    if (!valid) {
      showAlert('Macros must total 100%', `They currently total ${sum}%.`);
      return;
    }
    await updateProfile({
      calorieGoal: cals,
      macroSplit: split,
      goalType,
      activityLevel: activity,
      weeklyRateKg: goalType === 'maintain' ? 0 : lbToKg(weeklyRateLb),
    });
    router.back();
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Goals" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Calorie goal */}
        <View style={styles.card}>
          <Field label="Daily calorie goal">
            <Input value={calorieGoal} onChangeText={setCalorieGoal} keyboardType="numeric" suffix="cal" />
          </Field>
          <Pressable style={styles.recalcBtn} onPress={recalc}>
            <Icon name="sync" size={16} color={colors.primary} />
            <Text style={styles.recalcText}>Recalculate from my profile</Text>
          </Pressable>
        </View>

        {/* Macro split */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>Macronutrients</Text>
            <Text style={[styles.sumText, { color: valid ? colors.success : colors.danger }]}>{sum}%</Text>
          </View>
          <MacroStepper label="Carbohydrates" pct={split.carbs} grams={macros.carbsG} color={colors.carbs} onDelta={(d) => adjust('carbs', d)} />
          <MacroStepper label="Fat" pct={split.fat} grams={macros.fatG} color={colors.fat} onDelta={(d) => adjust('fat', d)} />
          <MacroStepper label="Protein" pct={split.protein} grams={macros.proteinG} color={colors.protein} onDelta={(d) => adjust('protein', d)} />
          <Text style={styles.hint}>Adjust in 5% steps. Must total 100%.</Text>
        </View>

        {/* Goal type */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Goal</Text>
          <Segmented
            value={goalType}
            onChange={setGoalType}
            options={[
              { label: 'Lose', value: 'lose' },
              { label: 'Maintain', value: 'maintain' },
              { label: 'Gain', value: 'gain' },
            ]}
          />
          {goalType !== 'maintain' && (
            <>
              <Text style={[styles.subLabel, { marginTop: spacing.lg }]}>Weekly {goalType === 'lose' ? 'loss' : 'gain'}</Text>
              <View style={styles.rateRow}>
                {RATES_LB.map((r) => (
                  <Pressable key={r} onPress={() => setWeeklyRateLb(r)} style={[styles.rateChip, weeklyRateLb === r && styles.rateChipActive]}>
                    <Text style={[styles.rateText, weeklyRateLb === r && styles.rateTextActive]}>{r} lb</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Activity */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Activity level</Text>
          {ACTS.map((a) => (
            <Pressable key={a} onPress={() => setActivity(a)} style={styles.actRow}>
              <Text style={[styles.actLabel, activity === a && { color: colors.primary, fontWeight: '700' }]}>{ACTIVITY_LABELS[a]}</Text>
              {activity === a ? <Icon name="check" size={18} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </View>

        <Button title="Save Goals" onPress={save} disabled={!valid} />
      </ScrollView>
    </View>
  );
}

function MacroStepper({
  label,
  pct,
  grams,
  color,
  onDelta,
}: {
  label: string;
  pct: number;
  grams: number;
  color: string;
  onDelta: (delta: number) => void;
}) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepLeft}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <View>
          <Text style={styles.stepLabel}>{label}</Text>
          <Text style={styles.stepGrams}>{grams} g</Text>
        </View>
      </View>
      <View style={styles.stepper}>
        <Pressable style={styles.stepBtn} onPress={() => onDelta(-5)}>
          <Text style={styles.stepBtnText}>−</Text>
        </Pressable>
        <Text style={styles.stepPct}>{pct}%</Text>
        <Pressable style={styles.stepBtn} onPress={() => onDelta(5)}>
          <Text style={styles.stepBtnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  cardTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.md },
  sumText: { fontSize: 16, fontWeight: '800' },
  recalcBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center', paddingVertical: spacing.sm },
  recalcText: { color: colors.primary, fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  stepLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 12, height: 12, borderRadius: 6 },
  stepLabel: { fontSize: 15, color: colors.text, fontWeight: '600' },
  stepGrams: { fontSize: 12, color: colors.textSecondary },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 20, fontWeight: '700', color: colors.primary },
  stepPct: { fontSize: 16, fontWeight: '800', color: colors.text, minWidth: 44, textAlign: 'center' },
  hint: { fontSize: 12, color: colors.textTertiary, marginTop: spacing.sm },
  subLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.sm },
  rateRow: { flexDirection: 'row', gap: spacing.sm },
  rateChip: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center' },
  rateChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  rateText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  rateTextActive: { color: colors.primary },
  actRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  actLabel: { fontSize: 15, color: colors.text },
});
