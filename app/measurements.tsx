import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button } from '../components/ui';
import { BigNumberInput } from '../components/forms';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useApp } from '../lib/store';
import { getMeasurementHistory, logMeasurement, MEASUREMENT_TYPES } from '../lib/db/tracking';
import { cmToIn, inToCm } from '../lib/nutrition/calculations';
import { humanDate } from '../lib/format';
import type { MeasurementEntry } from '../lib/types';

export default function MeasurementsScreen() {
  const { selectedDate, profile, bumpData } = useApp();
  const params = useLocalSearchParams<{ key?: string }>();
  const key = params.key || 'waist';
  const meta = MEASUREMENT_TYPES.find((m) => m.key === key);
  const metric = profile.units === 'metric';
  const unit = metric ? 'cm' : 'in';

  const [value, setValue] = useState('');
  const [history, setHistory] = useState<MeasurementEntry[]>([]);

  const reload = () => getMeasurementHistory(key).then((h) => setHistory(h.slice().reverse()));
  useEffect(() => {
    reload();
  }, [key]);

  const save = async () => {
    const v = parseFloat(value);
    if (!v || v <= 0) return;
    const cm = metric ? v : inToCm(v);
    await logMeasurement(selectedDate, key, cm);
    bumpData();
    router.back();
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={meta?.label || 'Measurement'} subtitle={humanDate(selectedDate)} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.inputCard}>
          <BigNumberInput value={value} onChangeText={setValue} suffix={unit} placeholder="0" />
          <Button title="Save" onPress={save} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
        </View>

        {history.length > 0 && (
          <>
            <Text style={styles.section}>History</Text>
            <View style={styles.card}>
              {history.map((h, i) => (
                <View key={h.id} style={[styles.row, i < history.length - 1 && styles.rowBorder]}>
                  <Text style={styles.date}>{humanDate(h.date)}</Text>
                  <Text style={styles.value}>
                    {(metric ? h.valueCm : cmToIn(h.valueCm)).toFixed(1)} {unit}
                  </Text>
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
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  date: { fontSize: 14, color: colors.text },
  value: { fontSize: 15, fontWeight: '700', color: colors.text },
});
