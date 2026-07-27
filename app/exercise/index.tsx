import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button, Segmented } from '../../components/ui';
import { Field, Input } from '../../components/forms';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { MET_EXERCISES, caloriesBurned } from '../../lib/exercise/met';
import { addExercise, deleteExercise, getExercisesForDate } from '../../lib/db/exercise';
import { getLatestWeight } from '../../lib/db/tracking';
import { fmtInt } from '../../lib/format';
import type { ExerciseEntry, ExerciseType } from '../../lib/types';

export default function ExerciseScreen() {
  const { selectedDate, bumpData, profile } = useApp();
  const [type, setType] = useState<ExerciseType>('cardio');
  const [entries, setEntries] = useState<ExerciseEntry[]>([]);
  const [weightKg, setWeightKg] = useState(profile.weightKg);

  // Cardio form
  const [search, setSearch] = useState('');
  const [selectedMet, setSelectedMet] = useState<{ name: string; met: number } | null>(null);
  const [minutes, setMinutes] = useState('30');
  const [caloriesOverride, setCaloriesOverride] = useState('');

  // Strength form
  const [strengthName, setStrengthName] = useState('');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('');

  const reload = () => getExercisesForDate(selectedDate).then(setEntries);
  useEffect(() => {
    reload();
    getLatestWeight().then((w) => setWeightKg(w?.weightKg ?? profile.weightKg));
  }, [selectedDate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? MET_EXERCISES.filter((e) => e.name.toLowerCase().includes(q)) : MET_EXERCISES;
  }, [search]);

  const autoCalories = selectedMet ? caloriesBurned(selectedMet.met, weightKg, parseFloat(minutes) || 0) : 0;
  const finalCalories = caloriesOverride ? parseInt(caloriesOverride) : autoCalories;

  const addCardio = async () => {
    if (!selectedMet || (parseFloat(minutes) || 0) <= 0) return;
    await addExercise({
      date: selectedDate,
      type: 'cardio',
      name: selectedMet.name,
      durationMin: parseFloat(minutes),
      caloriesBurned: finalCalories,
    });
    setSelectedMet(null);
    setSearch('');
    setCaloriesOverride('');
    bumpData();
    reload();
  };

  const addStrength = async () => {
    if (!strengthName.trim()) return;
    await addExercise({
      date: selectedDate,
      type: 'strength',
      name: strengthName.trim(),
      sets: parseInt(sets) || undefined,
      reps: parseInt(reps) || undefined,
      weightKg: weight ? parseFloat(weight) : undefined,
      caloriesBurned: 0, // strength doesn't add diary calories (matches MFP)
    });
    setStrengthName('');
    setWeight('');
    bumpData();
    reload();
  };

  const remove = async (id: string) => {
    await deleteExercise(id);
    bumpData();
    reload();
  };

  const totalBurned = entries.reduce((s, e) => s + (e.caloriesBurned ?? 0), 0);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Exercise" subtitle={`${fmtInt(totalBurned)} cal burned`} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Today's log */}
        {entries.length > 0 && (
          <View style={styles.card}>
            {entries.map((e, i) => (
              <View key={e.id} style={[styles.logRow, i < entries.length - 1 && styles.rowBorder]}>
                <Icon name="dumbbell" size={18} color={e.type === 'cardio' ? colors.exercise : colors.fat} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.logName}>{e.name}</Text>
                  <Text style={styles.logSub}>
                    {e.type === 'cardio'
                      ? `${e.durationMin} min · ${fmtInt(e.caloriesBurned ?? 0)} cal`
                      : `${e.sets}×${e.reps}${e.weightKg ? ` @ ${e.weightKg}kg` : ''}`}
                  </Text>
                </View>
                <Pressable onPress={() => remove(e.id)} hitSlop={10}>
                  <Icon name="trash" size={18} color={colors.textTertiary} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={styles.typeToggle}>
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { label: 'Cardio', value: 'cardio' },
              { label: 'Strength', value: 'strength' },
            ]}
          />
        </View>

        {type === 'cardio' ? (
          <View style={styles.card}>
            {selectedMet ? (
              <>
                <View style={styles.selectedRow}>
                  <Text style={styles.selectedName}>{selectedMet.name}</Text>
                  <Pressable onPress={() => setSelectedMet(null)}>
                    <Text style={styles.changeLink}>Change</Text>
                  </Pressable>
                </View>
                <View style={styles.rowFields}>
                  <View style={{ flex: 1 }}>
                    <Field label="Minutes"><Input value={minutes} onChangeText={setMinutes} keyboardType="numeric" suffix="min" /></Field>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Calories burned">
                      <Input
                        value={caloriesOverride || String(autoCalories)}
                        onChangeText={setCaloriesOverride}
                        keyboardType="numeric"
                        suffix="cal"
                      />
                    </Field>
                  </View>
                </View>
                <Text style={styles.metNote}>Estimated from your weight & duration. Tap to override.</Text>
                <Button title="Log Cardio" onPress={addCardio} />
              </>
            ) : (
              <>
                <View style={styles.searchBar}>
                  <Icon name="search" size={18} color={colors.textTertiary} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search exercises"
                    placeholderTextColor={colors.textTertiary}
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>
                {filtered.slice(0, 30).map((e) => (
                  <Pressable key={e.name} style={styles.exRow} onPress={() => setSelectedMet({ name: e.name, met: e.met })}>
                    <Text style={styles.exName}>{e.name}</Text>
                    <Text style={styles.exMet}>{caloriesBurned(e.met, weightKg, 30)} cal/30min</Text>
                  </Pressable>
                ))}
              </>
            )}
          </View>
        ) : (
          <View style={styles.card}>
            <Field label="Exercise name"><Input value={strengthName} onChangeText={setStrengthName} placeholder="e.g. Bench Press" /></Field>
            <View style={styles.rowFields}>
              <View style={{ flex: 1 }}><Field label="Sets"><Input value={sets} onChangeText={setSets} keyboardType="numeric" /></Field></View>
              <View style={{ flex: 1 }}><Field label="Reps"><Input value={reps} onChangeText={setReps} keyboardType="numeric" /></Field></View>
              <View style={{ flex: 1 }}><Field label="Weight"><Input value={weight} onChangeText={setWeight} keyboardType="numeric" suffix="kg" placeholder="—" /></Field></View>
            </View>
            <Text style={styles.metNote}>Strength training is logged for the record but doesn't change your calorie budget — same as MyFitnessPal.</Text>
            <Button title="Log Strength" onPress={addStrength} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  logName: { fontSize: 15, color: colors.text, fontWeight: '500' },
  logSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  typeToggle: { marginBottom: spacing.md },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.background, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, marginBottom: spacing.md },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  exRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  exName: { fontSize: 14, color: colors.text, flex: 1 },
  exMet: { fontSize: 12, color: colors.textSecondary },
  selectedRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  selectedName: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  changeLink: { color: colors.primary, fontWeight: '600' },
  rowFields: { flexDirection: 'row', gap: spacing.md },
  metNote: { fontSize: 12, color: colors.textTertiary, marginBottom: spacing.md },
});
