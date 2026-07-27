import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';
import { colors, spacing } from '../lib/theme';
import { humanDate, todayKey } from '../lib/format';
import { useApp } from '../lib/store';

/** Blue top bar with ‹ date › navigation, used on Home and Diary. */
export function DiaryDateHeader({ title, right }: { title?: string; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { selectedDate, shiftDate, goToToday } = useApp();
  const isToday = selectedDate === todayKey();

  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      {title ? <Text style={styles.appTitle}>{title}</Text> : null}
      <View style={styles.dateRow}>
        <Pressable hitSlop={12} onPress={() => shiftDate(-1)} style={styles.arrow}>
          <Icon name="chevron-left" size={26} color={colors.textInverse} />
        </Pressable>
        <Pressable onPress={goToToday} style={styles.dateBtn}>
          <Text style={styles.dateText}>{humanDate(selectedDate)}</Text>
          {!isToday ? <Text style={styles.todayHint}>Tap for today</Text> : null}
        </Pressable>
        <Pressable hitSlop={12} onPress={() => shiftDate(1)} style={styles.arrow}>
          <Icon name="chevron-right" size={26} color={colors.textInverse} />
        </Pressable>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  appTitle: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    opacity: 0.8,
    marginBottom: 2,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    padding: spacing.xs,
  },
  dateBtn: {
    alignItems: 'center',
  },
  dateText: {
    color: colors.textInverse,
    fontSize: 18,
    fontWeight: '700',
  },
  todayHint: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  right: {
    position: 'absolute',
    right: spacing.lg,
    top: undefined,
    bottom: spacing.md,
  },
});
