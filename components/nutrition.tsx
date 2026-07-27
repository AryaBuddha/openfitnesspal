/** Macro / nutrient breakdown components shown across diary & reports. */
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../lib/theme';
import { fmtInt, grams, pct } from '../lib/format';
import type { MacroGoals } from '../lib/nutrition/calculations';
import type { Nutrition } from '../lib/types';

function Bar({ value, goal, color }: { value: number; goal: number; color: string }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${pct(value, goal)}%`, backgroundColor: color }]} />
    </View>
  );
}

/** The three-macro row under the calorie summary (carbs / fat / protein). */
export function MacroBars({
  totals,
  goals,
  style,
  showValues = true,
}: {
  totals: Nutrition;
  goals: MacroGoals;
  style?: ViewStyle;
  showValues?: boolean;
}) {
  const macros = [
    { label: 'Carbs', value: totals.carbs, goal: goals.carbsG, color: colors.carbs },
    { label: 'Fat', value: totals.fat, goal: goals.fatG, color: colors.fat },
    { label: 'Protein', value: totals.protein, goal: goals.proteinG, color: colors.protein },
  ];
  return (
    <View style={[styles.macroRow, style]}>
      {macros.map((m) => (
        <View key={m.label} style={styles.macroCol}>
          <Text style={styles.macroLabel}>{m.label}</Text>
          <Bar value={m.value} goal={m.goal} color={m.color} />
          {showValues ? (
            <Text style={styles.macroValue}>
              {grams(m.value)} / {grams(m.goal)}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Legend row with color dot + macro percentage, used beside the donut. */
export function MacroLegend({ totals }: { totals: Nutrition }) {
  const cals = { carbs: totals.carbs * 4, fat: totals.fat * 9, protein: totals.protein * 4 };
  const total = Math.max(cals.carbs + cals.fat + cals.protein, 1);
  const items = [
    { label: 'Carbs', color: colors.carbs, g: totals.carbs, p: Math.round((cals.carbs / total) * 100) },
    { label: 'Fat', color: colors.fat, g: totals.fat, p: Math.round((cals.fat / total) * 100) },
    { label: 'Protein', color: colors.protein, g: totals.protein, p: Math.round((cals.protein / total) * 100) },
  ];
  return (
    <View style={styles.legend}>
      {items.map((it) => (
        <View key={it.label} style={styles.legendItem}>
          <View style={styles.legendHeader}>
            <View style={[styles.dot, { backgroundColor: it.color }]} />
            <Text style={styles.legendLabel}>{it.label}</Text>
          </View>
          <Text style={styles.legendPct}>{it.p}%</Text>
          <Text style={styles.legendGrams}>{grams(it.g)}</Text>
        </View>
      ))}
    </View>
  );
}

/** A single nutrient progress line (label, value/goal, %). Used in reports. */
export function NutrientLine({
  label,
  value,
  goal,
  unit,
  color = colors.primary,
}: {
  label: string;
  value: number;
  goal: number;
  unit: string;
  color?: string;
}) {
  return (
    <View style={styles.nutrientLine}>
      <View style={styles.nutrientHeader}>
        <Text style={styles.nutrientLabel}>{label}</Text>
        <Text style={styles.nutrientValue}>
          {fmtInt(value)}
          {unit} {goal ? `/ ${fmtInt(goal)}${unit}` : ''}
        </Text>
      </View>
      {goal ? <Bar value={value} goal={goal} color={color} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  macroRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  macroCol: {
    flex: 1,
    alignItems: 'center',
  },
  macroLabel: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: 4,
  },
  macroValue: {
    ...typography.tiny,
    marginTop: 4,
  },
  barTrack: {
    width: '100%',
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.divider,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flex: 1,
  },
  legendItem: {
    alignItems: 'center',
  },
  legendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  legendPct: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  legendGrams: {
    ...typography.tiny,
  },
  nutrientLine: {
    marginBottom: spacing.md,
  },
  nutrientHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  nutrientLabel: {
    ...typography.body,
  },
  nutrientValue: {
    ...typography.caption,
    fontWeight: '600',
  },
});
