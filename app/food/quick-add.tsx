import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button } from '../../components/ui';
import { Field, Input, BigNumberInput } from '../../components/forms';
import { colors, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { mealForNow } from '../../lib/useDayData';
import { caloriesFromMacros } from '../../lib/nutrition/calculations';
import { addDiaryEntry } from '../../lib/db/diary';
import { MEAL_KEYS, MEAL_LABELS } from '../../lib/types';
import type { MealKey } from '../../lib/types';
import { Pressable } from 'react-native';
import { radius } from '../../lib/theme';

export default function QuickAdd() {
  const { selectedDate, bumpData } = useApp();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const [meal, setMeal] = useState<MealKey>((params.meal as MealKey) || mealForNow());
  const date = params.date || selectedDate;

  const [calories, setCalories] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [protein, setProtein] = useState('');

  const macroCals = caloriesFromMacros({
    carbs: parseFloat(carbs) || 0,
    fat: parseFloat(fat) || 0,
    protein: parseFloat(protein) || 0,
  });
  const effectiveCalories = parseFloat(calories) || macroCals;

  const add = async () => {
    if (effectiveCalories <= 0) return;
    await addDiaryEntry({
      date,
      meal,
      foodId: 'quick',
      name: 'Quick Add',
      servingDescription: 'Quick add',
      quantity: 1,
      nutrition: {
        calories: effectiveCalories,
        carbs: parseFloat(carbs) || 0,
        fat: parseFloat(fat) || 0,
        protein: parseFloat(protein) || 0,
      },
      source: 'quick',
    });
    bumpData();
    router.back();
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Quick Add" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Calories</Text>
        <BigNumberInput
          value={calories}
          onChangeText={setCalories}
          placeholder={macroCals ? String(macroCals) : '0'}
          suffix="cal"
        />
        {macroCals > 0 && !calories ? (
          <Text style={styles.autoNote}>Auto-calculated from macros: {macroCals} cal</Text>
        ) : null}

        <Text style={[styles.label, { marginTop: spacing.xl }]}>Macros (optional)</Text>
        <View style={styles.macroRow}>
          <View style={{ flex: 1 }}>
            <Field label="Carbs"><Input value={carbs} onChangeText={setCarbs} keyboardType="numeric" suffix="g" placeholder="0" /></Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Fat"><Input value={fat} onChangeText={setFat} keyboardType="numeric" suffix="g" placeholder="0" /></Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Protein"><Input value={protein} onChangeText={setProtein} keyboardType="numeric" suffix="g" placeholder="0" /></Field>
          </View>
        </View>

        <Text style={styles.label}>Meal</Text>
        <View style={styles.mealRow}>
          {MEAL_KEYS.map((m) => (
            <Pressable key={m} onPress={() => setMeal(m)} style={[styles.mealChip, meal === m && styles.mealChipActive]}>
              <Text style={[styles.mealChipText, meal === m && styles.mealChipTextActive]}>{MEAL_LABELS[m]}</Text>
            </Pressable>
          ))}
        </View>

        <Button title="Add to Diary" onPress={add} style={{ marginTop: spacing.xl }} disabled={effectiveCalories <= 0} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.md },
  autoNote: { fontSize: 12, color: colors.primary, textAlign: 'center', marginTop: spacing.sm },
  macroRow: { flexDirection: 'row', gap: spacing.md },
  mealRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  mealChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  mealChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  mealChipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  mealChipTextActive: { color: colors.primary },
});
