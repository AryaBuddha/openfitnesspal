import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button } from '../components/ui';
import { BigNumberInput } from '../components/forms';
import { Icon } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useApp } from '../lib/store';
import { deleteWeight, getWeightHistory, logWeight } from '../lib/db/tracking';
import { kgToLb, lbToKg } from '../lib/nutrition/calculations';
import { humanDate, todayKey } from '../lib/format';
import type { WeightEntry } from '../lib/types';

export default function WeightScreen() {
  const { profile, selectedDate, updateProfile, bumpData } = useApp();
  const metric = profile.units === 'metric';
  const unit = metric ? 'kg' : 'lb';

  const [history, setHistory] = useState<WeightEntry[]>([]);
  const [value, setValue] = useState('');

  const reload = () => getWeightHistory().then((h) => setHistory(h.slice().reverse()));
  useEffect(() => {
    reload();
    getWeightHistory().then((h) => {
      const latest = h[h.length - 1];
      const kg = latest?.weightKg ?? profile.weightKg;
      setValue((metric ? kg : kgToLb(kg)).toFixed(1));
    });
  }, []);

  const save = async () => {
    const v = parseFloat(value);
    if (!v || v <= 0) return;
    const kg = metric ? v : lbToKg(v);
    const date = selectedDate > todayKey() ? todayKey() : selectedDate;
    await logWeight(date, kg);
    // Keep the profile's current weight in sync so goals stay accurate.
    await updateProfile({ weightKg: kg });
    bumpData();
    reload();
    router.back();
  };

  const remove = async (id: string) => {
    await deleteWeight(id);
    bumpData();
    reload();
  };

  const toDisplay = (kg: number) => (metric ? kg : kgToLb(kg));

  return (
    <View style={styles.container}>
      <ScreenHeader title="Log Weight" subtitle={humanDate(selectedDate)} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inputCard}>
          <BigNumberInput value={value} onChangeText={setValue} suffix={unit} placeholder="0" />
          <Button title="Save Weight" onPress={save} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
        </View>

        {history.length > 0 && (
          <>
            <Text style={styles.section}>History</Text>
            <View style={styles.card}>
              {history.map((h, i) => (
                <View key={h.id} style={[styles.histRow, i < history.length - 1 && styles.rowBorder]}>
                  <Text style={styles.histDate}>{humanDate(h.date)}</Text>
                  <Text style={styles.histValue}>{toDisplay(h.weightKg).toFixed(1)} {unit}</Text>
                  <Pressable onPress={() => remove(h.id)} hitSlop={10}>
                    <Icon name="trash" size={16} color={colors.textTertiary} />
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  inputCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl, ...shadow.card },
  section: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.lg, marginBottom: spacing.sm, marginLeft: spacing.xs },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: spacing.lg, ...shadow.card },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  histDate: { flex: 1, fontSize: 14, color: colors.text },
  histValue: { fontSize: 15, fontWeight: '700', color: colors.text },
});
