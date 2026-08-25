import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { showAlert } from '../../lib/alert';
import { exportTextFile } from '../../lib/exportFile';
import { Button, Segmented } from '../../components/ui';
import { Field, Input } from '../../components/forms';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { resetDatabase } from '../../lib/db/database';
import { getEntriesForDate } from '../../lib/db/diary';
import { getWeightHistory } from '../../lib/db/tracking';
import {
  cmToFtIn,
  ftInToCm,
  kgToLb,
  lbToKg,
} from '../../lib/nutrition/calculations';
import { todayKey, addDays } from '../../lib/format';
import type { Units } from '../../lib/types';

export default function Settings() {
  const { profile, updateProfile, bumpData } = useApp();
  const metric = profile.units === 'metric';

  const ftin = cmToFtIn(profile.heightCm);
  const [sex, setSex] = useState(profile.sex);
  const [birthYear, setBirthYear] = useState(String(profile.birthYear));
  const [heightCm, setHeightCm] = useState(String(Math.round(profile.heightCm)));
  const [heightFt, setHeightFt] = useState(String(ftin.ft));
  const [heightIn, setHeightIn] = useState(String(ftin.in));
  const [weight, setWeight] = useState(
    (metric ? profile.weightKg : kgToLb(profile.weightKg)).toFixed(1),
  );
  const [waterGoal, setWaterGoal] = useState(String(profile.waterGoalMl));
  const [stepGoal, setStepGoal] = useState(String(profile.stepGoal));

  const saveBody = async () => {
    const hCm = metric ? parseFloat(heightCm) : ftInToCm(parseInt(heightFt) || 0, parseInt(heightIn) || 0);
    const wKg = metric ? parseFloat(weight) : lbToKg(parseFloat(weight) || 0);
    await updateProfile({
      sex,
      birthYear: parseInt(birthYear) || profile.birthYear,
      heightCm: hCm,
      weightKg: wKg,
      waterGoalMl: parseInt(waterGoal) || profile.waterGoalMl,
      stepGoal: parseInt(stepGoal) || profile.stepGoal,
    });
    showAlert('Saved', 'Your settings were updated. You can recalculate calories in Goals.');
  };

  const setUnits = (u: Units) => {
    // Re-render inputs in the new unit system.
    updateProfile({ units: u });
    if (u === 'metric') {
      setHeightCm(String(Math.round(profile.heightCm)));
      setWeight(profile.weightKg.toFixed(1));
    } else {
      const f = cmToFtIn(profile.heightCm);
      setHeightFt(String(f.ft));
      setHeightIn(String(f.in));
      setWeight(kgToLb(profile.weightKg).toFixed(1));
    }
  };

  const exportData = async () => {
    const rows: string[] = ['date,meal,food,quantity,serving,calories,carbs,fat,protein'];
    for (let i = 30; i >= 0; i--) {
      const d = addDays(todayKey(), -i);
      const entries = await getEntriesForDate(d);
      for (const e of entries) {
        rows.push(
          [
            d,
            e.meal,
            `"${e.name.replace(/"/g, "'")}"`,
            e.quantity,
            `"${e.servingDescription}"`,
            Math.round(e.nutrition.calories * e.quantity),
            Math.round(e.nutrition.carbs * e.quantity),
            Math.round(e.nutrition.fat * e.quantity),
            Math.round(e.nutrition.protein * e.quantity),
          ].join(','),
        );
      }
    }
    const weights = await getWeightHistory();
    rows.push('', 'date,weight_kg');
    weights.forEach((w) => rows.push(`${w.date},${w.weightKg.toFixed(1)}`));
    await exportTextFile(`openfitnesspal-export-${todayKey()}.csv`, rows.join('\n'));
  };

  const resetAll = () => {
    showAlert('Reset all data?', 'This permanently deletes all logs and settings on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await resetDatabase();
          bumpData();
          router.replace('/onboarding');
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Units */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Units</Text>
          <Segmented
            value={profile.units}
            onChange={setUnits}
            options={[
              { label: 'Imperial (lb, ft)', value: 'imperial' },
              { label: 'Metric (kg, cm)', value: 'metric' },
            ]}
          />
        </View>

        {/* Body stats */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>About you</Text>
          <Field label="Sex">
            <Segmented value={sex} onChange={setSex} options={[{ label: 'Female', value: 'female' }, { label: 'Male', value: 'male' }]} />
          </Field>
          <Field label="Year of birth">
            <Input value={birthYear} onChangeText={setBirthYear} keyboardType="number-pad" maxLength={4} />
          </Field>
          <Field label="Height">
            {metric ? (
              <Input value={heightCm} onChangeText={setHeightCm} keyboardType="numeric" suffix="cm" />
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ flex: 1 }}><Input value={heightFt} onChangeText={setHeightFt} keyboardType="number-pad" suffix="ft" /></View>
                <View style={{ flex: 1 }}><Input value={heightIn} onChangeText={setHeightIn} keyboardType="number-pad" suffix="in" /></View>
              </View>
            )}
          </Field>
          <Field label="Current weight">
            <Input value={weight} onChangeText={setWeight} keyboardType="numeric" suffix={metric ? 'kg' : 'lb'} />
          </Field>
        </View>

        {/* Preferences */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Preferences</Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchLabel}>Add exercise calories</Text>
              <Text style={styles.switchSub}>Logged exercise increases your daily budget</Text>
            </View>
            <Switch
              value={profile.addExerciseCalories}
              onValueChange={(v) => updateProfile({ addExerciseCalories: v })}
              trackColor={{ true: colors.primary }}
            />
          </View>
          <Field label="Water goal" style={{ marginTop: spacing.md }}>
            <Input value={waterGoal} onChangeText={setWaterGoal} keyboardType="numeric" suffix="ml" />
          </Field>
          <Field label="Daily step goal">
            <Input value={stepGoal} onChangeText={setStepGoal} keyboardType="numeric" suffix="steps" />
          </Field>
        </View>

        <Button title="Save Settings" onPress={saveBody} />

        {/* Data */}
        <View style={[styles.card, { marginTop: spacing.lg }]}>
          <Text style={styles.cardTitle}>Data</Text>
          <Button title="Export data (CSV)" variant="secondary" onPress={exportData} style={{ marginBottom: spacing.md }} />
          <Button title="Reset all data" variant="danger" onPress={resetAll} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  cardTitle: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: spacing.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchLabel: { fontSize: 15, color: colors.text, fontWeight: '600' },
  switchSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
