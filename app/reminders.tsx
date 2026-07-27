import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { Icon } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { getKV, setKV } from '../lib/db/profile';
import { cancelReminder, scheduleReminder, type Reminder } from '../lib/notifications';
import { uid } from '../lib/id';

const DEFAULTS: Omit<Reminder, 'id' | 'enabled' | 'notificationId'>[] = [
  { hour: 8, minute: 0, label: 'Log your breakfast' },
  { hour: 12, minute: 30, label: 'Log your lunch' },
  { hour: 19, minute: 0, label: 'Log your dinner' },
  { hour: 21, minute: 0, label: 'Log your weight & complete diary' },
];

function fmtTime(h: number, m: number): string {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    getKV('reminders').then((v) => {
      if (v) {
        try {
          setReminders(JSON.parse(v));
          return;
        } catch {}
      }
      setReminders(DEFAULTS.map((d) => ({ ...d, id: uid('rem_'), enabled: false })));
    });
  }, []);

  const persist = async (next: Reminder[]) => {
    setReminders(next);
    await setKV('reminders', JSON.stringify(next));
  };

  const toggle = async (id: string, value: boolean) => {
    const next = await Promise.all(
      reminders.map(async (r) => {
        if (r.id !== id) return r;
        if (value) {
          const notificationId = await scheduleReminder({ ...r, enabled: true });
          return { ...r, enabled: !!notificationId, notificationId };
        }
        await cancelReminder(r.notificationId);
        return { ...r, enabled: false, notificationId: undefined };
      }),
    );
    persist(next);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Reminders" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {Platform.OS === 'web' ? (
          <View style={styles.webNote}>
            <Icon name="info" size={18} color={colors.warning} />
            <Text style={styles.webNoteText}>Reminders use device notifications — try them on the iOS or Android app.</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          {reminders.map((r, i) => (
            <View key={r.id} style={[styles.row, i < reminders.length - 1 && styles.rowBorder]}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Icon name="bell" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{r.label}</Text>
                <Text style={styles.time}>{fmtTime(r.hour, r.minute)} daily</Text>
              </View>
              <Switch value={r.enabled} onValueChange={(v) => toggle(r.id, v)} trackColor={{ true: colors.primary }} />
            </View>
          ))}
        </View>
        <Text style={styles.hint}>Turn on the reminders you want. They repeat every day at the set time.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  webNote: { flexDirection: 'row', gap: spacing.sm, backgroundColor: '#FFF5E6', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  webNoteText: { flex: 1, fontSize: 13, color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: spacing.lg, ...shadow.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  iconBox: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, color: colors.text, fontWeight: '500' },
  time: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  hint: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: spacing.md },
});
