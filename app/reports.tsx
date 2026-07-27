import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { Segmented } from '../components/ui';
import { MacroDonut, BarChart } from '../components/charts';
import { MacroBars, MacroLegend, NutrientLine } from '../components/nutrition';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useApp } from '../lib/store';
import { useDayData } from '../lib/useDayData';
import { getDayNutrition } from '../lib/db/diary';
import { macroGrams, caloriesFromMacros } from '../lib/nutrition/calculations';
import { addDays, fmtInt, weekdayShort } from '../lib/format';
import { MEAL_KEYS, MEAL_LABELS, MICRONUTRIENTS } from '../lib/types';
import type { Nutrition } from '../lib/types';

type Range = 'day' | 'week';
type View3 = 'calories' | 'macros' | 'nutrients';

export default function Reports() {
  const { profile, selectedDate, macroGoals, dataVersion } = useApp();
  const day = useDayData(selectedDate);
  const [range, setRange] = useState<Range>('day');
  const [view, setView] = useState<View3>('calories');
  const [week, setWeek] = useState<{ date: string; n: Nutrition }[]>([]);

  useEffect(() => {
    (async () => {
      const days: { date: string; n: Nutrition }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(selectedDate, -i);
        days.push({ date: d, n: await getDayNutrition(d) });
      }
      setWeek(days);
    })();
  }, [selectedDate, dataVersion]);

  const width = Dimensions.get('window').width - spacing.md * 2 - spacing.lg * 2;

  const weekAvg: Nutrition = useMemo(() => {
    if (!week.length) return { calories: 0, carbs: 0, fat: 0, protein: 0 };
    const sum = week.reduce(
      (acc, d) => {
        for (const k of Object.keys(d.n) as (keyof Nutrition)[]) {
          const v = d.n[k];
          if (typeof v === 'number') acc[k] = (acc[k] ?? 0) + v;
        }
        return acc;
      },
      { calories: 0, carbs: 0, fat: 0, protein: 0 } as Nutrition,
    );
    const out = {} as Nutrition;
    for (const k of Object.keys(sum) as (keyof Nutrition)[]) {
      const v = sum[k];
      if (typeof v === 'number') out[k] = Math.round((v / week.length) * 10) / 10;
    }
    return out;
  }, [week]);

  const totals = range === 'day' ? day.foodTotals : weekAvg;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Nutrition" subtitle={range === 'day' ? 'Today' : 'Last 7 days (avg)'} />
      <View style={styles.controls}>
        <Segmented value={range} onChange={setRange} options={[{ label: 'Day', value: 'day' }, { label: 'Week', value: 'week' }]} />
        <View style={{ height: spacing.sm }} />
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { label: 'Calories', value: 'calories' },
            { label: 'Macros', value: 'macros' },
            { label: 'Nutrients', value: 'nutrients' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {view === 'calories' && (
          <>
            {range === 'week' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Daily calories</Text>
                <BarChart
                  width={width}
                  goal={profile.calorieGoal}
                  data={week.map((d) => ({ label: weekdayShort(d.date), value: Math.round(d.n.calories) }))}
                />
                <Text style={styles.avgNote}>Average: {fmtInt(weekAvg.calories)} cal · Goal: {fmtInt(profile.calorieGoal)}</Text>
              </View>
            )}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Calories by meal</Text>
              {range === 'day' ? (
                MEAL_KEYS.map((m) => {
                  const cal = Math.round(day.mealTotals[m].calories);
                  const p = totals.calories ? Math.round((cal / day.foodTotals.calories) * 100) : 0;
                  return <MealBar key={m} label={MEAL_LABELS[m]} value={cal} pct={p} />;
                })
              ) : (
                <Text style={styles.avgNote}>Switch to Day view to see per-meal breakdown.</Text>
              )}
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{fmtInt(totals.calories)} cal</Text>
              </View>
            </View>
          </>
        )}

        {view === 'macros' && (
          <>
            <View style={styles.card}>
              <View style={styles.macroTop}>
                <MacroDonut carbs={totals.carbs} fat={totals.fat} protein={totals.protein} />
                <MacroLegend totals={totals} />
              </View>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Grams vs goal</Text>
              <MacroBars totals={totals} goals={macroGoals} />
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Energy from macros</Text>
              <NutrientLine label="From Carbs" value={totals.carbs * 4} goal={profile.calorieGoal * (profile.macroSplit.carbs / 100)} unit="cal" color={colors.carbs} />
              <NutrientLine label="From Fat" value={totals.fat * 9} goal={profile.calorieGoal * (profile.macroSplit.fat / 100)} unit="cal" color={colors.fat} />
              <NutrientLine label="From Protein" value={totals.protein * 4} goal={profile.calorieGoal * (profile.macroSplit.protein / 100)} unit="cal" color={colors.protein} />
            </View>
          </>
        )}

        {view === 'nutrients' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Nutrients {range === 'week' ? '(daily avg)' : ''}</Text>
            <NutrientLine label="Calories" value={totals.calories} goal={profile.calorieGoal} unit="" color={colors.primary} />
            <NutrientLine label="Carbohydrates" value={totals.carbs} goal={macroGoals.carbsG} unit="g" color={colors.carbs} />
            <NutrientLine label="Fat" value={totals.fat} goal={macroGoals.fatG} unit="g" color={colors.fat} />
            <NutrientLine label="Protein" value={totals.protein} goal={macroGoals.proteinG} unit="g" color={colors.protein} />
            {MICRONUTRIENTS.filter((mn) => mn.goal > 0).map((mn) => (
              <NutrientLine
                key={mn.key}
                label={mn.label}
                value={(totals[mn.key] as number) ?? 0}
                goal={mn.goal}
                unit={mn.unit === '%' ? '%' : mn.unit}
                color={colors.textSecondary}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function MealBar({ label, value, pct }: { label: string; value: number; pct: number }) {
  return (
    <View style={styles.mealBar}>
      <View style={styles.mealBarHeader}>
        <Text style={styles.mealBarLabel}>{label}</Text>
        <Text style={styles.mealBarValue}>{fmtInt(value)} cal · {pct}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  controls: { padding: spacing.md, backgroundColor: colors.primary },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  cardTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.md },
  macroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  avgNote: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
  mealBar: { marginBottom: spacing.md },
  mealBarHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  mealBarLabel: { fontSize: 14, color: colors.text, fontWeight: '600' },
  mealBarValue: { fontSize: 13, color: colors.textSecondary },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  totalValue: { fontSize: 15, fontWeight: '700', color: colors.primary },
});
