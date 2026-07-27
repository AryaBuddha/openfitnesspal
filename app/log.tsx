import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenHeader } from '../components/ScreenHeader';
import { Icon, IconName } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { mealForNow } from '../lib/useDayData';
import { MEAL_LABELS } from '../lib/types';

interface Action {
  icon: IconName;
  label: string;
  sublabel: string;
  color: string;
  onPress: () => void;
}

export default function LogScreen() {
  const meal = mealForNow();
  const actions: Action[] = [
    {
      icon: 'search',
      label: 'Food',
      sublabel: 'Search the database',
      color: colors.primary,
      onPress: () => router.replace({ pathname: '/food/search', params: { meal } }),
    },
    {
      icon: 'barcode',
      label: 'Scan a Barcode',
      sublabel: 'Free — no premium needed',
      color: colors.carbs,
      onPress: () => router.replace({ pathname: '/food/scan', params: { meal } }),
    },
    {
      icon: 'bolt',
      label: 'Quick Add',
      sublabel: 'Calories & macros',
      color: colors.protein,
      onPress: () => router.replace({ pathname: '/food/quick-add', params: { meal } }),
    },
    {
      icon: 'dumbbell',
      label: 'Exercise',
      sublabel: 'Cardio & strength',
      color: colors.exercise,
      onPress: () => router.replace('/exercise'),
    },
    {
      icon: 'water',
      label: 'Water',
      sublabel: 'Log your intake',
      color: colors.water,
      onPress: () => router.replace('/water'),
    },
    {
      icon: 'scale',
      label: 'Weight',
      sublabel: 'Track your progress',
      color: colors.fat,
      onPress: () => router.replace('/weight'),
    },
    {
      icon: 'food',
      label: 'Recipe',
      sublabel: 'Build from ingredients',
      color: colors.success,
      onPress: () => router.replace('/recipe'),
    },
    {
      icon: 'clock',
      label: 'Fasting',
      sublabel: 'Intermittent fasting timer',
      color: colors.warning,
      onPress: () => router.replace('/fasting'),
    },
  ];

  return (
    <View style={styles.container}>
      <ScreenHeader title="Add to Diary" subtitle={`Defaulting to ${MEAL_LABELS[meal]}`} />
      <ScrollView contentContainerStyle={styles.grid}>
        {actions.map((a) => (
          <Pressable key={a.label} style={styles.tile} onPress={a.onPress}>
            <View style={[styles.iconCircle, { backgroundColor: a.color + '18' }]}>
              <Icon name={a.icon} size={28} color={a.color} />
            </View>
            <Text style={styles.tileLabel}>{a.label}</Text>
            <Text style={styles.tileSub}>{a.sublabel}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  tile: {
    width: '47%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'flex-start',
    ...shadow.card,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  tileLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  tileSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
