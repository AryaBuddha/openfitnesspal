import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { showAlert } from '../../lib/alert';
import { Button } from '../../components/ui';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { scaleNutrition } from '../../lib/nutrition/calculations';
import { addDiaryEntry, deleteDiaryEntry, getEntriesForDate, updateDiaryEntry } from '../../lib/db/diary';
import { addPendingIngredient } from '../../lib/recipeDraft';
import { fmtInt, grams } from '../../lib/format';
import { MEAL_KEYS, MEAL_LABELS } from '../../lib/types';
import type { DiaryEntry, Food, FoodServing, MealKey, Nutrition } from '../../lib/types';

function popFlow(count: number) {
  try {
    // @ts-ignore dismiss exists at runtime in expo-router
    if (typeof router.dismiss === 'function') router.dismiss(count);
    else router.back();
  } catch {
    router.back();
  }
}

export default function FoodAdd() {
  const { selectedDate, bumpData } = useApp();
  const params = useLocalSearchParams<{ food?: string; entryId?: string; meal?: string; date?: string; mode?: string }>();
  const isEdit = !!params.entryId;
  const isIngredient = params.mode === 'ingredient';

  const food: Food | null = useMemo(() => {
    if (params.food) {
      try {
        return JSON.parse(params.food) as Food;
      } catch {
        return null;
      }
    }
    return null;
  }, [params.food]);

  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [meal, setMeal] = useState<MealKey>((params.meal as MealKey) || 'breakfast');
  const [quantity, setQuantity] = useState('1');
  const [servingIndex, setServingIndex] = useState(0);

  // Load entry in edit mode.
  useEffect(() => {
    if (params.entryId) {
      getEntriesForDate(params.date || selectedDate).then((entries) => {
        const found = entries.find((e) => e.id === params.entryId);
        if (found) {
          setEntry(found);
          setMeal(found.meal);
          setQuantity(String(found.quantity));
        }
      });
    }
  }, [params.entryId, params.date, selectedDate]);

  const servings: FoodServing[] = food?.servings?.length
    ? food.servings
    : [{ description: food?.servingDescription || entry?.servingDescription || '1 serving', multiplier: 1 }];

  // Per-serving nutrition for the currently-selected serving.
  const perServing: Nutrition = useMemo(() => {
    if (isEdit && entry) return entry.nutrition;
    if (food) return scaleNutrition(food.nutritionPerServing, servings[servingIndex]?.multiplier ?? 1);
    return { calories: 0, carbs: 0, fat: 0, protein: 0 };
  }, [isEdit, entry, food, servings, servingIndex]);

  const qty = parseFloat(quantity) || 0;
  const total = scaleNutrition(perServing, qty);

  const name = food?.name || entry?.name || 'Food';
  const brand = food?.brand || entry?.brand;

  const save = async () => {
    if (qty <= 0) return;
    if (isIngredient && food) {
      const serving = servings[servingIndex];
      addPendingIngredient({
        name: food.name,
        quantity: qty,
        servingDescription: serving.description,
        nutrition: perServing,
      });
      popFlow(2);
      return;
    }
    if (isEdit && entry) {
      await updateDiaryEntry(entry.id, { quantity: qty, meal });
      bumpData();
      popFlow(1);
    } else if (food) {
      const serving = servings[servingIndex];
      await addDiaryEntry({
        date: params.date || selectedDate,
        meal,
        foodId: food.id,
        name: food.name,
        brand: food.brand,
        servingDescription: serving.description,
        quantity: qty,
        nutrition: perServing,
        source: food.source,
      });
      bumpData();
      popFlow(2);
    }
  };

  const remove = () => {
    if (!entry) return;
    showAlert('Delete entry', `Remove ${entry.name} from your diary?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDiaryEntry(entry.id);
          bumpData();
          popFlow(1);
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isIngredient ? 'Add Ingredient' : isEdit ? 'Edit Entry' : 'Add Food'}
        right={
          <Pressable onPress={save} hitSlop={10}>
            <Icon name="check" size={24} color={colors.textInverse} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.foodName}>{name}</Text>
        {brand ? <Text style={styles.brand}>{brand}</Text> : null}

        {/* Calorie hero */}
        <View style={styles.hero}>
          <Text style={styles.heroValue}>{fmtInt(total.calories)}</Text>
          <Text style={styles.heroLabel}>calories</Text>
        </View>

        {/* Macro preview */}
        <View style={styles.macroPreview}>
          <MacroBox label="Carbs" value={grams(total.carbs)} color={colors.carbs} />
          <MacroBox label="Fat" value={grams(total.fat)} color={colors.fat} />
          <MacroBox label="Protein" value={grams(total.protein)} color={colors.protein} />
        </View>

        {/* Meal */}
        {!isIngredient && <Text style={styles.fieldLabel}>Meal</Text>}
        <View style={[styles.mealRow, isIngredient && { display: 'none' }]}>
          {MEAL_KEYS.map((m) => (
            <Pressable key={m} onPress={() => setMeal(m)} style={[styles.mealChip, meal === m && styles.mealChipActive]}>
              <Text style={[styles.mealChipText, meal === m && styles.mealChipTextActive]}>{MEAL_LABELS[m]}</Text>
            </Pressable>
          ))}
        </View>

        {/* Serving size (add mode only) */}
        {!isEdit && servings.length > 1 ? (
          <>
            <Text style={styles.fieldLabel}>Serving size</Text>
            <View style={styles.servingWrap}>
              {servings.map((s, i) => (
                <Pressable key={s.description} onPress={() => setServingIndex(i)} style={[styles.servingChip, servingIndex === i && styles.servingChipActive]}>
                  <Text style={[styles.servingText, servingIndex === i && styles.servingTextActive]}>{s.description}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text style={styles.fieldLabel}>Serving</Text>
            <Text style={styles.servingStatic}>{servings[0].description}</Text>
          </>
        )}

        {/* Quantity */}
        <Text style={styles.fieldLabel}>Number of servings</Text>
        <View style={styles.qtyRow}>
          <Pressable style={styles.qtyBtn} onPress={() => setQuantity((q) => String(Math.max(0.5, (parseFloat(q) || 1) - 0.5)))}>
            <Text style={styles.qtyBtnText}>−</Text>
          </Pressable>
          <TextInput
            style={styles.qtyInput}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="numeric"
            selectTextOnFocus
          />
          <Pressable style={styles.qtyBtn} onPress={() => setQuantity((q) => String((parseFloat(q) || 0) + 0.5))}>
            <Text style={styles.qtyBtnText}>+</Text>
          </Pressable>
        </View>

        {/* Nutrition facts */}
        <View style={styles.factsCard}>
          <Text style={styles.factsTitle}>Nutrition (this serving × {qty || 0})</Text>
          <FactRow label="Calories" value={`${fmtInt(total.calories)}`} />
          <FactRow label="Total Fat" value={grams(total.fat)} />
          {total.saturatedFat ? <FactRow label="  Saturated Fat" value={grams(total.saturatedFat)} indent /> : null}
          <FactRow label="Cholesterol" value={total.cholesterol ? `${fmtInt(total.cholesterol)}mg` : '—'} />
          <FactRow label="Sodium" value={total.sodium ? `${fmtInt(total.sodium)}mg` : '—'} />
          <FactRow label="Total Carbs" value={grams(total.carbs)} />
          {total.fiber ? <FactRow label="  Fiber" value={grams(total.fiber)} indent /> : null}
          {total.sugar ? <FactRow label="  Sugars" value={grams(total.sugar)} indent /> : null}
          <FactRow label="Protein" value={grams(total.protein)} last />
        </View>

        <Button title={isIngredient ? 'Add Ingredient' : isEdit ? 'Save Changes' : 'Add to Diary'} onPress={save} />
        {isEdit ? (
          <Button title="Delete Entry" variant="danger" onPress={remove} style={{ marginTop: spacing.md }} />
        ) : null}
      </ScrollView>
    </View>
  );
}

function MacroBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.macroBox}>
      <View style={[styles.macroBar, { backgroundColor: color }]} />
      <Text style={styles.macroBoxValue}>{value}</Text>
      <Text style={styles.macroBoxLabel}>{label}</Text>
    </View>
  );
}

function FactRow({ label, value, indent, last }: { label: string; value: string; indent?: boolean; last?: boolean }) {
  return (
    <View style={[styles.factRow, !last && styles.factBorder]}>
      <Text style={[styles.factLabel, indent && { color: colors.textSecondary, fontWeight: '400' }]}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  foodName: { fontSize: 22, fontWeight: '800', color: colors.text },
  brand: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  hero: { alignItems: 'center', marginVertical: spacing.lg },
  heroValue: { fontSize: 52, fontWeight: '800', color: colors.primary },
  heroLabel: { fontSize: 14, color: colors.textSecondary, marginTop: -6 },
  macroPreview: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  macroBox: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, alignItems: 'center', ...shadow.card },
  macroBar: { width: 28, height: 4, borderRadius: 2, marginBottom: spacing.sm },
  macroBoxValue: { fontSize: 16, fontWeight: '800', color: colors.text },
  macroBoxLabel: { fontSize: 12, color: colors.textSecondary },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.sm, marginTop: spacing.md },
  mealRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  mealChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  mealChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  mealChipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  mealChipTextActive: { color: colors.primary },
  servingWrap: { gap: spacing.sm },
  servingChip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border },
  servingChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  servingText: { fontSize: 14, color: colors.text },
  servingTextActive: { color: colors.primary, fontWeight: '700' },
  servingStatic: { fontSize: 16, color: colors.text, fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  qtyBtn: { width: 50, height: 50, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 26, fontWeight: '700', color: colors.primary },
  qtyInput: { flex: 1, height: 50, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.text },
  factsCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginVertical: spacing.lg, ...shadow.card },
  factsTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: spacing.sm },
  factRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  factBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  factLabel: { fontSize: 14, color: colors.text, fontWeight: '600' },
  factValue: { fontSize: 14, color: colors.text },
});
