import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button } from '../../components/ui';
import { Field, Input } from '../../components/forms';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { createRecipe } from '../../lib/db/recipes';
import { drainPendingIngredients } from '../../lib/recipeDraft';
import { scaleNutrition, sumNutrition } from '../../lib/nutrition/calculations';
import { fmtInt, grams } from '../../lib/format';
import type { RecipeIngredient } from '../../lib/types';

export default function CreateRecipe() {
  const [name, setName] = useState('');
  const [servings, setServings] = useState('4');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);

  // Collect ingredients picked from the food search.
  useFocusEffect(
    useCallback(() => {
      const pending = drainPendingIngredients();
      if (pending.length) setIngredients((prev) => [...prev, ...pending]);
    }, []),
  );

  const total = sumNutrition(ingredients.map((i) => scaleNutrition(i.nutrition, i.quantity)));
  const nServings = Math.max(1, parseInt(servings) || 1);
  const perServing = scaleNutrition(total, 1 / nServings);

  const removeIngredient = (idx: number) => setIngredients((prev) => prev.filter((_, i) => i !== idx));

  const save = async () => {
    if (!name.trim() || ingredients.length === 0) return;
    await createRecipe({ name: name.trim(), servings: nServings, ingredients });
    router.back();
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Create Recipe" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Field label="Recipe name">
          <Input value={name} onChangeText={setName} placeholder="e.g. Chicken stir fry" />
        </Field>
        <Field label="Number of servings">
          <Input value={servings} onChangeText={setServings} keyboardType="numeric" />
        </Field>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>Ingredients ({ingredients.length})</Text>
          <Pressable onPress={() => router.push({ pathname: '/food/search', params: { mode: 'ingredient' } })}>
            <Text style={styles.addLink}>+ Add</Text>
          </Pressable>
        </View>

        {ingredients.length === 0 ? (
          <Text style={styles.empty}>No ingredients yet. Tap “+ Add” to search foods.</Text>
        ) : (
          <View style={styles.card}>
            {ingredients.map((ing, i) => (
              <View key={i} style={[styles.ingRow, i < ingredients.length - 1 && styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ingName}>{ing.name}</Text>
                  <Text style={styles.ingSub}>
                    {ing.quantity} × {ing.servingDescription} · {fmtInt(ing.nutrition.calories * ing.quantity)} cal
                  </Text>
                </View>
                <Pressable onPress={() => removeIngredient(i)} hitSlop={10}>
                  <Icon name="trash" size={16} color={colors.textTertiary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {ingredients.length > 0 && (
          <View style={styles.totalCard}>
            <Text style={styles.totalTitle}>Per serving ({nServings} servings)</Text>
            <View style={styles.totalRow}>
              <Total label="Cal" value={fmtInt(perServing.calories)} />
              <Total label="Carbs" value={grams(perServing.carbs)} />
              <Total label="Fat" value={grams(perServing.fat)} />
              <Total label="Protein" value={grams(perServing.protein)} />
            </View>
          </View>
        )}

        <Button title="Save Recipe" onPress={save} disabled={!name.trim() || ingredients.length === 0} style={{ marginTop: spacing.lg }} />
      </ScrollView>
    </View>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.total}>
      <Text style={styles.totalValue}>{value}</Text>
      <Text style={styles.totalLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  section: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6 },
  addLink: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  empty: { color: colors.textTertiary, fontSize: 14, textAlign: 'center', paddingVertical: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: spacing.lg, ...shadow.card },
  ingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  ingName: { fontSize: 15, color: colors.text, fontWeight: '500' },
  ingSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  totalCard: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.lg },
  totalTitle: { fontSize: 12, fontWeight: '700', color: colors.primary, marginBottom: spacing.md, textTransform: 'uppercase' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  total: { alignItems: 'center' },
  totalValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  totalLabel: { fontSize: 11, color: colors.textSecondary },
});
