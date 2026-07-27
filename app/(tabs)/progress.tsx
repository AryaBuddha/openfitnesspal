import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { LineChart } from '../../components/charts';
import { Segmented, Button } from '../../components/ui';
import { Icon } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { getWeightHistory } from '../../lib/db/tracking';
import { getLatestMeasurements, MEASUREMENT_TYPES } from '../../lib/db/tracking';
import { bmi, bmiCategory, cmToIn, kgToLb } from '../../lib/nutrition/calculations';
import { shortDate } from '../../lib/format';
import type { MeasurementEntry, WeightEntry } from '../../lib/types';

type Tab = 'weight' | 'measurements';
type Timeframe = '30' | '90' | '365' | 'all';

export default function ProgressScreen() {
  const { profile, dataVersion } = useApp();
  const [tab, setTab] = useState<Tab>('weight');
  const [timeframe, setTimeframe] = useState<Timeframe>('90');
  const [history, setHistory] = useState<WeightEntry[]>([]);
  const [measurements, setMeasurements] = useState<Record<string, MeasurementEntry>>({});

  useEffect(() => {
    getWeightHistory().then(setHistory);
    getLatestMeasurements().then(setMeasurements);
  }, [dataVersion]);

  const metric = profile.units === 'metric';
  const wUnit = metric ? 'kg' : 'lb';
  const toDisplay = (kg: number) => (metric ? kg : kgToLb(kg));

  const startKg = history[0]?.weightKg ?? profile.weightKg;
  const currentKg = history[history.length - 1]?.weightKg ?? profile.weightKg;
  const changeKg = currentKg - startKg;
  const toGoalKg = currentKg - profile.goalWeightKg;

  const chartData = useMemo(() => {
    let filtered = history;
    if (timeframe !== 'all') {
      const days = parseInt(timeframe);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      const cutKey = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
      filtered = history.filter((h) => h.date >= cutKey);
    }
    return filtered.map((h) => ({ label: shortDate(h.date), value: Math.round(toDisplay(h.weightKg) * 10) / 10 }));
  }, [history, timeframe, metric]);

  const width = Dimensions.get('window').width - spacing.md * 2 - spacing.lg * 2;
  const bmiVal = bmi(currentKg, profile.heightCm);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Progress" showBack={false} />
      <View style={styles.tabBar}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { label: 'Weight', value: 'weight' },
            { label: 'Measurements', value: 'measurements' },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'weight' ? (
          <>
            <View style={styles.statsRow}>
              <BigStat label="Starting" value={`${toDisplay(startKg).toFixed(1)}`} unit={wUnit} />
              <BigStat label="Current" value={`${toDisplay(currentKg).toFixed(1)}`} unit={wUnit} highlight />
              <BigStat label="Goal" value={`${toDisplay(profile.goalWeightKg).toFixed(1)}`} unit={wUnit} />
            </View>

            <View style={styles.card}>
              <View style={styles.changeRow}>
                <ChangeChip label="Total change" value={changeKg} unit={wUnit} toDisplay={toDisplay} invertGood={profile.goalType === 'lose'} />
                <ChangeChip label="To goal" value={toGoalKg} unit={wUnit} toDisplay={toDisplay} neutral />
              </View>
              <View style={styles.tfRow}>
                {(['30', '90', '365', 'all'] as Timeframe[]).map((t) => (
                  <Pressable key={t} onPress={() => setTimeframe(t)} style={[styles.tfBtn, timeframe === t && styles.tfBtnActive]}>
                    <Text style={[styles.tfText, timeframe === t && styles.tfTextActive]}>
                      {t === 'all' ? 'All' : t === '365' ? '1y' : `${t}d`}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <LineChart
                data={chartData}
                width={width}
                goal={Math.round(toDisplay(profile.goalWeightKg) * 10) / 10}
                fmt={(n) => n.toFixed(0)}
              />
            </View>

            <View style={styles.card}>
              <View style={styles.bmiRow}>
                <View>
                  <Text style={styles.bmiLabel}>Body Mass Index (BMI)</Text>
                  <Text style={styles.bmiCat}>{bmiCategory(bmiVal)}</Text>
                </View>
                <Text style={styles.bmiValue}>{bmiVal.toFixed(1)}</Text>
              </View>
            </View>

            <Button title="Log Weight" icon={<Icon name="scale" size={18} color={colors.textInverse} />} onPress={() => router.push('/weight')} />
          </>
        ) : (
          <>
            <View style={styles.card}>
              {MEASUREMENT_TYPES.map((m, i) => {
                const entry = measurements[m.key];
                const val = entry ? (metric ? entry.valueCm : cmToIn(entry.valueCm)) : null;
                return (
                  <Pressable
                    key={m.key}
                    style={[styles.measureRow, i < MEASUREMENT_TYPES.length - 1 && styles.rowBorder]}
                    onPress={() => router.push({ pathname: '/measurements', params: { key: m.key } })}
                  >
                    <Text style={styles.measureLabel}>{m.label}</Text>
                    <View style={styles.measureRight}>
                      <Text style={styles.measureValue}>
                        {val != null ? `${val.toFixed(1)} ${metric ? 'cm' : 'in'}` : 'Not set'}
                      </Text>
                      <Icon name="chevron-right" size={18} color={colors.textTertiary} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.hint}>Tap a measurement to log a new value. One entry per day.</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function BigStat({ label, value, unit, highlight }: { label: string; value: string; unit: string; highlight?: boolean }) {
  return (
    <View style={[styles.bigStat, highlight && styles.bigStatHighlight]}>
      <Text style={styles.bigStatLabel}>{label}</Text>
      <Text style={[styles.bigStatValue, highlight && { color: colors.primary }]}>{value}</Text>
      <Text style={styles.bigStatUnit}>{unit}</Text>
    </View>
  );
}

function ChangeChip({
  label,
  value,
  unit,
  toDisplay,
  invertGood,
  neutral,
}: {
  label: string;
  value: number;
  unit: string;
  toDisplay: (kg: number) => number;
  invertGood?: boolean;
  neutral?: boolean;
}) {
  const disp = toDisplay(Math.abs(value));
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  const good = neutral ? undefined : invertGood ? value < 0 : value > 0;
  const color = neutral ? colors.text : good ? colors.success : value === 0 ? colors.text : colors.warning;
  return (
    <View style={styles.changeChip}>
      <Text style={styles.changeLabel}>{label}</Text>
      <Text style={[styles.changeValue, { color }]}>
        {sign}
        {disp.toFixed(1)} {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabBar: { padding: spacing.md, backgroundColor: colors.primary, paddingTop: 0 },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  bigStat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    ...shadow.card,
  },
  bigStatHighlight: { borderWidth: 1.5, borderColor: colors.primary },
  bigStatLabel: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  bigStatValue: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 2 },
  bigStatUnit: { fontSize: 11, color: colors.textTertiary },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  changeRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  changeChip: { flex: 1 },
  changeLabel: { fontSize: 12, color: colors.textSecondary },
  changeValue: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  tfRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tfBtn: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.divider },
  tfBtnActive: { backgroundColor: colors.primary },
  tfText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  tfTextActive: { color: colors.textInverse },
  bmiRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bmiLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  bmiCat: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  bmiValue: { fontSize: 28, fontWeight: '800', color: colors.primary },
  measureRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  measureLabel: { fontSize: 15, color: colors.text },
  measureRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  measureValue: { fontSize: 14, color: colors.textSecondary },
  hint: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: spacing.sm },
});
