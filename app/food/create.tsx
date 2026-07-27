import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button } from '../../components/ui';
import { Field, Input } from '../../components/forms';
import { colors, spacing } from '../../lib/theme';
import { createCustomFood } from '../../lib/db/foods';
import type { Food, FoodServing, Nutrition } from '../../lib/types';

export default function CreateFood() {
  const params = useLocalSearchParams<{ barcode?: string; meal?: string; date?: string }>();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [serving, setServing] = useState('1 serving');
  const [servingGrams, setServingGrams] = useState('');
  const [n, setN] = useState<Record<string, string>>({});

  const set = (k: string) => (v: string) => setN((prev) => ({ ...prev, [k]: v }));
  const num = (k: string) => (n[k] ? parseFloat(n[k]) : undefined);

  const canSave = name.trim().length > 0 && (num('calories') ?? 0) >= 0 && !!n['calories'];

  const save = async () => {
    if (!canSave) return;
    const nutrition: Nutrition = {
      calories: num('calories') ?? 0,
      carbs: num('carbs') ?? 0,
      fat: num('fat') ?? 0,
      protein: num('protein') ?? 0,
      saturatedFat: num('saturatedFat'),
      transFat: num('transFat'),
      cholesterol: num('cholesterol'),
      sodium: num('sodium'),
      potassium: num('potassium'),
      fiber: num('fiber'),
      sugar: num('sugar'),
    };
    const grams = servingGrams ? parseFloat(servingGrams) : undefined;
    const servings: FoodServing[] = [{ description: serving || '1 serving', multiplier: 1 }];
    if (grams) {
      servings.push({ description: `100 g`, multiplier: 100 / grams });
      servings.push({ description: `1 g`, multiplier: 1 / grams });
    }
    const created = await createCustomFood({
      name: name.trim(),
      brand: brand.trim() || undefined,
      barcode: params.barcode,
      servingDescription: serving || '1 serving',
      servingWeightGrams: grams,
      nutritionPerServing: nutrition,
      servings,
    });

    // Jump straight to logging the new food.
    const food: Food = created;
    router.replace({
      pathname: '/food/add',
      params: { food: JSON.stringify(food), meal: params.meal, date: params.date },
    });
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Create Food" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {params.barcode ? <Text style={styles.barcode}>Barcode: {params.barcode}</Text> : null}

        <Field label="Description *">
          <Input value={name} onChangeText={setName} placeholder="e.g. Homemade granola" />
        </Field>
        <Field label="Brand (optional)">
          <Input value={brand} onChangeText={setBrand} placeholder="e.g. Trader Joe's" />
        </Field>

        <View style={styles.rowFields}>
          <View style={{ flex: 2 }}>
            <Field label="Serving size">
              <Input value={serving} onChangeText={setServing} placeholder="1 cup" />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Grams">
              <Input value={servingGrams} onChangeText={setServingGrams} keyboardType="numeric" suffix="g" placeholder="—" />
            </Field>
          </View>
        </View>

        <Text style={styles.section}>Per serving</Text>
        <NRow label="Calories *" k="calories" set={set} n={n} suffix="cal" />
        <View style={styles.rowFields}>
          <NCol label="Carbs" k="carbs" set={set} n={n} />
          <NCol label="Fat" k="fat" set={set} n={n} />
          <NCol label="Protein" k="protein" set={set} n={n} />
        </View>

        <Text style={styles.section}>Optional details</Text>
        <View style={styles.rowFields}>
          <NCol label="Sat. Fat" k="saturatedFat" set={set} n={n} />
          <NCol label="Trans Fat" k="transFat" set={set} n={n} />
          <NCol label="Sodium" k="sodium" set={set} n={n} unit="mg" />
        </View>
        <View style={styles.rowFields}>
          <NCol label="Fiber" k="fiber" set={set} n={n} />
          <NCol label="Sugar" k="sugar" set={set} n={n} />
          <NCol label="Cholest." k="cholesterol" set={set} n={n} unit="mg" />
        </View>

        <Button title="Save & Log Food" onPress={save} disabled={!canSave} style={{ marginTop: spacing.lg }} />
      </ScrollView>
    </View>
  );
}

function NRow({ label, k, set, n, suffix }: { label: string; k: string; set: (k: string) => (v: string) => void; n: Record<string, string>; suffix?: string }) {
  return (
    <Field label={label}>
      <Input value={n[k] ?? ''} onChangeText={set(k)} keyboardType="numeric" suffix={suffix ?? 'g'} placeholder="0" />
    </Field>
  );
}

function NCol({ label, k, set, n, unit = 'g' }: { label: string; k: string; set: (k: string) => (v: string) => void; n: Record<string, string>; unit?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Field label={label}>
        <Input value={n[k] ?? ''} onChangeText={set(k)} keyboardType="numeric" suffix={unit} placeholder="0" />
      </Field>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  barcode: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.md },
  rowFields: { flexDirection: 'row', gap: spacing.md },
  section: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.md, marginTop: spacing.sm },
});
