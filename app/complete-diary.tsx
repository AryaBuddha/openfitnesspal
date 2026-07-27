import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button } from '../components/ui';
import { Icon } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useApp, currentYear } from '../lib/store';
import { useDayData } from '../lib/useDayData';
import {
  CALORIE_FLOOR,
  ageFromBirthYear,
  fiveWeekProjection,
  kgToLb,
  tdee,
} from '../lib/nutrition/calculations';
import { fmtInt, humanDate } from '../lib/format';

export default function CompleteDiary() {
  const { profile, selectedDate } = useApp();
  const day = useDayData(selectedDate);

  const food = Math.round(day.foodTotals.calories);
  const exercise = profile.addExerciseCalories ? day.exerciseCalories : 0;
  const net = food - exercise;

  const maintenance = tdee({
    sex: profile.sex,
    weightKg: profile.weightKg,
    heightCm: profile.heightCm,
    age: ageFromBirthYear(profile.birthYear, currentYear()),
    activityLevel: profile.activityLevel,
  });

  const projectedKg = fiveWeekProjection({
    currentWeightKg: profile.weightKg,
    maintenance,
    netCaloriesToday: net,
  });

  const metric = profile.units === 'metric';
  const unit = metric ? 'kg' : 'lb';
  const toDisp = (kg: number) => (metric ? kg : kgToLb(kg));
  const deltaKg = projectedKg - profile.weightKg;
  const belowFloor = food > 0 && food < CALORIE_FLOOR[profile.sex];

  return (
    <View style={styles.container}>
      <ScreenHeader title="Complete Diary" subtitle={humanDate(selectedDate)} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          <View style={styles.checkCircle}>
            <Icon name="check" size={40} color={colors.textInverse} strokeWidth={3} />
          </View>
          <Text style={styles.heroTitle}>Nice work!</Text>
          {food === 0 ? (
            <Text style={styles.heroSub}>Log some food to see your 5-week projection.</Text>
          ) : (
            <>
              <Text style={styles.heroSub}>If every day were like today…</Text>
              <Text style={styles.projValue}>
                {toDisp(projectedKg).toFixed(1)} {unit}
              </Text>
              <Text style={styles.projLabel}>in 5 weeks</Text>
              <Text style={[styles.delta, { color: deltaKg < 0 ? colors.success : deltaKg > 0 ? colors.warning : colors.textSecondary }]}>
                {deltaKg > 0 ? '+' : deltaKg < 0 ? '−' : ''}
                {Math.abs(toDisp(profile.weightKg + deltaKg) - toDisp(profile.weightKg)).toFixed(1)} {unit} from now
              </Text>
            </>
          )}
        </View>

        {belowFloor && (
          <View style={styles.warnCard}>
            <Icon name="info" size={20} color={colors.warning} />
            <Text style={styles.warnText}>
              You've logged under {CALORIE_FLOOR[profile.sex]} calories. Eating too little can stall progress — make sure you're fueling enough.
            </Text>
          </View>
        )}

        <View style={styles.statsCard}>
          <Stat label="Goal" value={`${fmtInt(profile.calorieGoal)}`} />
          <Stat label="Food" value={`${fmtInt(food)}`} />
          <Stat label="Exercise" value={`${fmtInt(exercise)}`} />
          <Stat label="Net" value={`${fmtInt(net)}`} highlight />
        </View>

        <Button title="Done" onPress={() => router.back()} style={{ marginTop: spacing.lg }} />
      </ScrollView>
    </View>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, highlight && { color: colors.primary }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  heroCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', ...shadow.card },
  checkCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  heroTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  heroSub: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs, textAlign: 'center' },
  projValue: { fontSize: 44, fontWeight: '800', color: colors.primary, marginTop: spacing.md },
  projLabel: { fontSize: 14, color: colors.textSecondary, marginTop: -4 },
  delta: { fontSize: 15, fontWeight: '700', marginTop: spacing.sm },
  warnCard: { flexDirection: 'row', gap: spacing.md, backgroundColor: '#FFF5E6', borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md },
  warnText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  statsCard: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md, ...shadow.card },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
});
