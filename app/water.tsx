import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { Icon } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useApp } from '../lib/store';
import { addWater, clearWater, getWaterTotal, removeLastWater } from '../lib/db/tracking';
import { pct } from '../lib/format';

const PRESETS = [
  { label: 'Glass', ml: 250 },
  { label: 'Bottle', ml: 500 },
  { label: 'Large', ml: 750 },
];

export default function WaterScreen() {
  const { selectedDate, profile, bumpData } = useApp();
  const [total, setTotal] = useState(0);

  const reload = () => getWaterTotal(selectedDate).then(setTotal);
  useEffect(() => {
    reload();
  }, [selectedDate]);

  const goal = profile.waterGoalMl;
  const progress = pct(total, goal);
  const cups = (total / 250).toFixed(1);

  const add = async (ml: number) => {
    await addWater(selectedDate, ml);
    bumpData();
    reload();
  };
  const undo = async () => {
    await removeLastWater(selectedDate);
    bumpData();
    reload();
  };
  const clear = async () => {
    await clearWater(selectedDate);
    bumpData();
    reload();
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Water" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.dropletWrap}>
            <Icon name="water" size={64} color={colors.water} />
            <Text style={styles.total}>{total}</Text>
            <Text style={styles.unit}>ml · {cups} cups</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.goalText}>
            Goal: {goal} ml ({(goal / 250).toFixed(0)} cups) · {Math.round(progress)}%
          </Text>
        </View>

        <View style={styles.presetRow}>
          {PRESETS.map((p) => (
            <Pressable key={p.label} style={styles.preset} onPress={() => add(p.ml)}>
              <Icon name="plus" size={18} color={colors.water} strokeWidth={2.4} />
              <Text style={styles.presetLabel}>{p.label}</Text>
              <Text style={styles.presetMl}>{p.ml} ml</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.actionBtn} onPress={undo}>
            <Text style={styles.actionText}>Undo last</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={clear}>
            <Text style={[styles.actionText, { color: colors.danger }]}>Clear day</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', ...shadow.card },
  dropletWrap: { alignItems: 'center', marginBottom: spacing.lg },
  total: { fontSize: 44, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  unit: { fontSize: 14, color: colors.textSecondary },
  progressTrack: { width: '100%', height: 10, borderRadius: radius.pill, backgroundColor: colors.divider, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.water, borderRadius: radius.pill },
  goalText: { fontSize: 13, color: colors.textSecondary, marginTop: spacing.md },
  presetRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  preset: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', gap: 4, ...shadow.card },
  presetLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  presetMl: { fontSize: 12, color: colors.textSecondary },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginTop: spacing.lg },
  actionBtn: { padding: spacing.md },
  actionText: { color: colors.primary, fontWeight: '600', fontSize: 14 },
});
