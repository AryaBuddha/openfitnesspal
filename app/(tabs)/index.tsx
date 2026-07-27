import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { DiaryDateHeader } from '../../components/DiaryDateHeader';
import { CalorieRing, MacroDonut } from '../../components/charts';
import { MacroLegend } from '../../components/nutrition';
import { Icon, IconName } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { useDayData } from '../../lib/useDayData';
import { fmtInt, todayKey } from '../../lib/format';
import { getLoggedDates } from '../../lib/db/diary';
import { getLatestWeight } from '../../lib/db/tracking';
import { kgToLb } from '../../lib/nutrition/calculations';

function computeStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const set = new Set(dates);
  let streak = 0;
  const d = new Date();
  // Allow the streak to count from today or yesterday.
  if (!set.has(todayKey())) d.setDate(d.getDate() - 1);
  for (;;) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (set.has(key)) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}

export default function HomeScreen() {
  const { profile, selectedDate, macroGoals, dataVersion } = useApp();
  const day = useDayData(selectedDate);
  const [streak, setStreak] = useState(0);
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);

  useEffect(() => {
    getLoggedDates().then((d) => setStreak(computeStreak(d)));
    getLatestWeight().then((w) => setLatestWeightKg(w?.weightKg ?? profile.weightKg));
  }, [dataVersion, profile.weightKg]);

  const food = Math.round(day.foodTotals.calories);
  const exercise = profile.addExerciseCalories ? day.exerciseCalories : 0;
  const remaining = profile.calorieGoal - food + exercise;
  const over = remaining < 0;

  const weightUnit = profile.units === 'metric' ? 'kg' : 'lb';
  const showWeight = (kg: number) => (profile.units === 'metric' ? kg : kgToLb(kg));

  return (
    <View style={styles.container}>
      <DiaryDateHeader
        title="OPENFITNESSPAL"
        right={
          <View style={styles.streakChip}>
            <Icon name="flame" size={14} color={colors.textInverse} />
            <Text style={styles.streakText}>{streak}</Text>
          </View>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Calories ring */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Calories</Text>
          <View style={styles.ringRow}>
            <CalorieRing
              size={150}
              consumed={food}
              goal={profile.calorieGoal}
              exercise={exercise}
              centerLabel={fmtInt(Math.abs(remaining))}
              centerSubLabel={over ? 'Over' : 'Remaining'}
            />
            <View style={styles.ringStats}>
              <Stat label="Goal" value={fmtInt(profile.calorieGoal)} />
              <Stat label="Food" value={fmtInt(food)} />
              <Stat label="Exercise" value={fmtInt(exercise)} color={colors.exercise} />
              <View style={styles.divider} />
              <Stat label={over ? 'Over' : 'Remaining'} value={fmtInt(remaining)} color={over ? colors.danger : colors.primary} bold />
            </View>
          </View>
        </View>

        {/* Macros */}
        <Pressable style={styles.card} onPress={() => router.push('/reports')}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Macros</Text>
            <Icon name="chevron-right" size={18} color={colors.textTertiary} />
          </View>
          <View style={styles.macroRow}>
            <MacroDonut carbs={day.foodTotals.carbs} fat={day.foodTotals.fat} protein={day.foodTotals.protein} />
            <MacroLegend totals={day.foodTotals} />
          </View>
        </Pressable>

        {/* Habits */}
        <View style={styles.habitRow}>
          <HabitCard
            icon="water"
            color={colors.water}
            label="Water"
            value={`${day.waterMl}`}
            unit="ml"
            onPress={() => router.push('/water')}
          />
          <HabitCard
            icon="dumbbell"
            color={colors.exercise}
            label="Exercise"
            value={`${fmtInt(day.exerciseCalories)}`}
            unit="cal"
            onPress={() => router.push('/exercise')}
          />
        </View>
        <View style={styles.habitRow}>
          <HabitCard
            icon="scale"
            color={colors.fat}
            label="Weight"
            value={latestWeightKg != null ? `${showWeight(latestWeightKg).toFixed(1)}` : '—'}
            unit={weightUnit}
            onPress={() => router.push('/weight')}
          />
          <HabitCard
            icon="target"
            color={colors.success}
            label="Goal"
            value={`${showWeight(profile.goalWeightKg).toFixed(0)}`}
            unit={weightUnit}
            onPress={() => router.push('/settings/goals')}
          />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionLabel}>Quick actions</Text>
        <View style={styles.quickRow}>
          <QuickAction icon="search" label="Food" onPress={() => router.push('/food/search')} />
          <QuickAction icon="barcode" label="Scan" onPress={() => router.push('/food/scan')} />
          <QuickAction icon="bolt" label="Quick" onPress={() => router.push('/food/quick-add')} />
          <QuickAction icon="clock" label="Fast" onPress={() => router.push('/fasting')} />
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value, color = colors.text, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }, bold && { fontWeight: '800' }]}>{value}</Text>
    </View>
  );
}

function HabitCard({
  icon,
  color,
  label,
  value,
  unit,
  onPress,
}: {
  icon: IconName;
  color: string;
  label: string;
  value: string;
  unit: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.habitCard} onPress={onPress}>
      <View style={[styles.habitIcon, { backgroundColor: color + '18' }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View>
        <Text style={styles.habitValue}>
          {value} <Text style={styles.habitUnit}>{unit}</Text>
        </Text>
        <Text style={styles.habitLabel}>{label}</Text>
      </View>
    </Pressable>
  );
}

function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.quickAction} onPress={onPress}>
      <View style={styles.quickIcon}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  streakText: { color: colors.textInverse, fontWeight: '800', fontSize: 13 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.md,
  },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringStats: { flex: 1, gap: spacing.xs },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLabel: { fontSize: 13, color: colors.textSecondary },
  statValue: { fontSize: 15, fontWeight: '700' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 4 },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  habitRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  habitCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  habitIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  habitValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  habitUnit: { fontSize: 12, fontWeight: '600', color: colors.textTertiary },
  habitLabel: { fontSize: 12, color: colors.textSecondary },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickAction: { alignItems: 'center', gap: 6, flex: 1 },
  quickIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
});
