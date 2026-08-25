import React, { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { showAlert } from '../../lib/alert';
import { DiaryDateHeader } from '../../components/DiaryDateHeader';
import { Icon } from '../../components/icons';
import { MacroBars } from '../../components/nutrition';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { useDayData } from '../../lib/useDayData';
import { fmtInt, humanDate } from '../../lib/format';
import { MEAL_KEYS, MEAL_LABELS } from '../../lib/types';
import type { DiaryEntry, MealKey } from '../../lib/types';
import { copyDay } from '../../lib/db/diary';

export default function DiaryScreen() {
  const { profile, selectedDate, macroGoals, bumpData } = useApp();
  const day = useDayData(selectedDate);

  const food = Math.round(day.foodTotals.calories);
  const exercise = profile.addExerciseCalories ? day.exerciseCalories : 0;
  const remaining = profile.calorieGoal - food + exercise;
  const over = remaining < 0;

  const openFood = useCallback(
    (meal: MealKey) => router.push({ pathname: '/food/search', params: { meal, date: selectedDate } }),
    [selectedDate],
  );
  const editEntry = useCallback(
    (entry: DiaryEntry) => router.push({ pathname: '/food/add', params: { entryId: entry.id } }),
    [],
  );

  const onCopyDay = () => {
    showAlert('Copy diary', 'Copy all of yesterday\'s food to this day?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Copy',
        onPress: async () => {
          const from = new Date(selectedDate);
          from.setDate(from.getDate() - 1);
          const key = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
          await copyDay(key, selectedDate);
          bumpData();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <DiaryDateHeader
        title="DIARY"
        right={
          <Pressable onPress={() => router.push('/reports')} hitSlop={10}>
            <Icon name="progress" size={22} color={colors.textInverse} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Calorie equation card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Calories Remaining</Text>
          <View style={styles.equation}>
            <EqItem value={fmtInt(profile.calorieGoal)} label="Goal" />
            <EqOp op="−" />
            <EqItem value={fmtInt(food)} label="Food" />
            <EqOp op="+" />
            <EqItem value={fmtInt(exercise)} label="Exercise" />
            <EqOp op="=" />
            <EqItem value={fmtInt(remaining)} label="Remaining" highlight color={over ? colors.danger : colors.primary} />
          </View>
        </View>

        {/* Meals */}
        {MEAL_KEYS.map((meal) => (
          <MealSection
            key={meal}
            meal={meal}
            entries={day.entriesByMeal[meal]}
            calories={Math.round(day.mealTotals[meal].calories)}
            onAdd={() => openFood(meal)}
            onEntry={editEntry}
          />
        ))}

        {/* Exercise */}
        <View style={styles.mealCard}>
          <View style={styles.mealHeader}>
            <Text style={styles.mealName}>Exercise</Text>
            <Text style={styles.mealCals}>{fmtInt(day.exerciseCalories)} cal · {day.exerciseMinutes} min</Text>
          </View>
          {day.exercises.map((e) => (
            <Pressable key={e.id} style={styles.entryRow} onPress={() => router.push('/exercise')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryName}>{e.name}</Text>
                <Text style={styles.entrySub}>
                  {e.type === 'cardio'
                    ? `${e.durationMin ?? 0} minutes`
                    : `${e.sets ?? 0}×${e.reps ?? 0}${e.weightKg ? ` @ ${Math.round(e.weightKg)}kg` : ''}`}
                </Text>
              </View>
              <Text style={styles.entryCals}>{e.caloriesBurned ? `${fmtInt(e.caloriesBurned)}` : '—'}</Text>
            </Pressable>
          ))}
          <AddRow label="Add Exercise" onPress={() => router.push('/exercise')} />
        </View>

        {/* Water */}
        <Pressable style={styles.waterCard} onPress={() => router.push('/water')}>
          <Icon name="water" size={22} color={colors.water} />
          <Text style={styles.waterText}>Water</Text>
          <Text style={styles.waterValue}>{day.waterMl} ml</Text>
          <Icon name="chevron-right" size={20} color={colors.textTertiary} />
        </Pressable>

        {/* Macros */}
        <View style={styles.macroCard}>
          <MacroBars totals={day.foodTotals} goals={macroGoals} />
        </View>

        {/* Complete diary */}
        <Pressable style={styles.completeBtn} onPress={() => router.push('/complete-diary')}>
          <Icon name="check" size={20} color={colors.textInverse} />
          <Text style={styles.completeText}>Complete Diary</Text>
        </Pressable>

        <Pressable style={styles.copyRow} onPress={onCopyDay}>
          <Icon name="copy" size={16} color={colors.primary} />
          <Text style={styles.copyText}>Copy from yesterday</Text>
        </Pressable>

        <Text style={styles.footerNote}>
          {humanDate(selectedDate)} · Log everything you eat to stay on track.
        </Text>
      </ScrollView>
    </View>
  );
}

function MealSection({
  meal,
  entries,
  calories,
  onAdd,
  onEntry,
}: {
  meal: MealKey;
  entries: DiaryEntry[];
  calories: number;
  onAdd: () => void;
  onEntry: (e: DiaryEntry) => void;
}) {
  return (
    <View style={styles.mealCard}>
      <View style={styles.mealHeader}>
        <Text style={styles.mealName}>{MEAL_LABELS[meal]}</Text>
        <Text style={styles.mealCals}>{fmtInt(calories)}</Text>
      </View>
      {entries.map((e) => (
        <Pressable key={e.id} style={styles.entryRow} onPress={() => onEntry(e)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.entryName} numberOfLines={1}>
              {e.name}
            </Text>
            <Text style={styles.entrySub} numberOfLines={1}>
              {e.quantity !== 1 ? `${e.quantity} × ` : ''}
              {e.servingDescription}
              {e.brand ? ` · ${e.brand}` : ''}
            </Text>
          </View>
          <Text style={styles.entryCals}>{fmtInt(e.nutrition.calories * e.quantity)}</Text>
        </Pressable>
      ))}
      <AddRow label="Add Food" onPress={onAdd} />
    </View>
  );
}

function AddRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.addRow} onPress={onPress}>
      <Icon name="plus" size={16} color={colors.primary} strokeWidth={2.4} />
      <Text style={styles.addText}>{label}</Text>
    </Pressable>
  );
}

function EqItem({
  value,
  label,
  highlight,
  color = colors.text,
}: {
  value: string;
  label: string;
  highlight?: boolean;
  color?: string;
}) {
  return (
    <View style={styles.eqItem}>
      <Text style={[styles.eqValue, highlight && { fontSize: 20 }, { color }]}>{value}</Text>
      <Text style={styles.eqLabel}>{label}</Text>
    </View>
  );
}

function EqOp({ op }: { op: string }) {
  return <Text style={styles.eqOp}>{op}</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.md,
  },
  equation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eqItem: { alignItems: 'center', flex: 1 },
  eqValue: { fontSize: 16, fontWeight: '800' },
  eqLabel: { fontSize: 10, color: colors.textTertiary, marginTop: 2 },
  eqOp: { fontSize: 14, color: colors.textTertiary, marginHorizontal: 2 },
  mealCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    backgroundColor: colors.background,
  },
  mealName: { fontSize: 15, fontWeight: '700', color: colors.text },
  mealCals: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  entryName: { fontSize: 15, color: colors.text },
  entrySub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  entryCals: { fontSize: 14, fontWeight: '600', color: colors.text, marginLeft: spacing.md },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  addText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  waterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  waterText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  waterValue: { fontSize: 14, color: colors.textSecondary },
  macroCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.success,
    borderRadius: radius.md,
    height: 50,
    marginTop: spacing.xs,
  },
  completeText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  copyText: { color: colors.primary, fontWeight: '600' },
  footerNote: {
    textAlign: 'center',
    color: colors.textTertiary,
    fontSize: 12,
    marginBottom: spacing.lg,
  },
});
