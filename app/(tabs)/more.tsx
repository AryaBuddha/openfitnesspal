import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../components/icons';
import { colors, radius, shadow, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { GOAL_LABEL } from '../../lib/labels';

interface Item {
  icon: IconName;
  label: string;
  color: string;
  route: string;
}

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Tracking',
    items: [
      { icon: 'food', label: 'Foods, Meals & Recipes', color: colors.primary, route: '/recipe' },
      { icon: 'dumbbell', label: 'Exercise', color: colors.exercise, route: '/exercise' },
      { icon: 'water', label: 'Water', color: colors.water, route: '/water' },
      { icon: 'scale', label: 'Weight & Measurements', color: colors.fat, route: '/(tabs)/progress' },
      { icon: 'clock', label: 'Intermittent Fasting', color: colors.warning, route: '/fasting' },
    ],
  },
  {
    title: 'Insights',
    items: [
      { icon: 'progress', label: 'Nutrition Report', color: colors.carbs, route: '/reports' },
      { icon: 'target', label: 'Goals', color: colors.success, route: '/settings/goals' },
    ],
  },
  {
    title: 'App',
    items: [
      { icon: 'bell', label: 'Reminders', color: colors.protein, route: '/reminders' },
      { icon: 'settings', label: 'Settings', color: colors.textSecondary, route: '/settings' },
      { icon: 'user', label: 'Account', color: colors.primary, route: '/account' },
    ],
  },
];

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useApp();

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.avatar}>
          <Icon name="user" size={30} color={colors.textInverse} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Your Profile</Text>
          <Text style={styles.subtitle}>
            {GOAL_LABEL[profile.goalType]} · {profile.calorieGoal} cal/day
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {GROUPS.map((g) => (
          <View key={g.title} style={styles.group}>
            <Text style={styles.groupTitle}>{g.title}</Text>
            <View style={styles.card}>
              {g.items.map((item, i) => (
                <Pressable
                  key={item.label}
                  style={[styles.row, i < g.items.length - 1 && styles.rowBorder]}
                  onPress={() => router.push(item.route as never)}
                >
                  <View style={[styles.iconBox, { backgroundColor: item.color + '18' }]}>
                    <Icon name={item.icon} size={20} color={item.color} />
                  </View>
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  <Icon name="chevron-right" size={18} color={colors.textTertiary} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Text style={styles.version}>OpenFitnessPal · Free & open source · v1.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    padding: spacing.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: colors.textInverse, fontSize: 20, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  group: { marginBottom: spacing.lg },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  iconBox: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '500' },
  version: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: spacing.md },
});
