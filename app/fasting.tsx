import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button } from '../components/ui';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { getKV, setKV } from '../lib/db/profile';

interface FastState {
  startMs: number;
  targetHours: number;
}

const PROTOCOLS = [
  { label: '12:12', fast: 12, hint: 'Beginner' },
  { label: '14:10', fast: 14, hint: 'Easy' },
  { label: '16:8', fast: 16, hint: 'Popular' },
  { label: '18:6', fast: 18, hint: 'Advanced' },
  { label: '20:4', fast: 20, hint: 'Warrior' },
];

function fmtDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function Fasting() {
  const [state, setState] = useState<FastState | null>(null);
  const [target, setTarget] = useState(16);
  const [now, setNow] = useState(Date.now());
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    getKV('fast_state').then((v) => {
      if (v) {
        try {
          setState(JSON.parse(v));
        } catch {}
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (state) {
      timer.current = setInterval(() => setNow(Date.now()), 1000);
      return () => {
        if (timer.current) clearInterval(timer.current);
      };
    }
  }, [state]);

  const start = async () => {
    const s: FastState = { startMs: Date.now(), targetHours: target };
    setState(s);
    setNow(Date.now());
    await setKV('fast_state', JSON.stringify(s));
  };

  const end = async () => {
    setState(null);
    await setKV('fast_state', '');
  };

  if (!loaded) return <View style={styles.container} />;

  const elapsed = state ? now - state.startMs : 0;
  const targetMs = state ? state.targetHours * 3600 * 1000 : 0;
  const frac = state ? Math.min(elapsed / targetMs, 1) : 0;
  const complete = frac >= 1;
  const endTime = state ? new Date(state.startMs + targetMs) : null;

  const size = 240;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Intermittent Fasting" />
      <ScrollView contentContainerStyle={styles.scroll}>
        {state ? (
          <>
            <View style={styles.ringWrap}>
              <Svg width={size} height={size}>
                <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
                  <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.divider} strokeWidth={stroke} fill="none" />
                  <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={complete ? colors.success : colors.warning}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={`${circ}`}
                    strokeDashoffset={circ * (1 - frac)}
                    fill="none"
                  />
                </G>
              </Svg>
              <View style={styles.ringCenter}>
                <Text style={styles.elapsed}>{fmtDuration(elapsed)}</Text>
                <Text style={styles.elapsedLabel}>{Math.round(frac * 100)}% of {state.targetHours}h</Text>
              </View>
            </View>

            <Text style={styles.status}>
              {complete ? '🎉 Fasting goal reached! You can eat now.' : `Eating window opens at ${endTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
            </Text>
            <Text style={styles.startedAt}>
              Started {new Date(state.startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>

            <Button title="End Fast" variant={complete ? 'primary' : 'danger'} onPress={end} style={{ marginTop: spacing.xl }} />
          </>
        ) : (
          <>
            <Text style={styles.intro}>Choose a fasting protocol and start your timer.</Text>
            {PROTOCOLS.map((p) => (
              <Pressable key={p.label} onPress={() => setTarget(p.fast)} style={[styles.protocol, target === p.fast && styles.protocolActive]}>
                <View>
                  <Text style={[styles.protocolLabel, target === p.fast && { color: colors.primary }]}>{p.label}</Text>
                  <Text style={styles.protocolHint}>{p.fast}h fast · {24 - p.fast}h eating · {p.hint}</Text>
                </View>
                <View style={[styles.radio, target === p.fast && styles.radioActive]}>
                  {target === p.fast ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            ))}
            <Button title="Start Fast" onPress={start} style={{ marginTop: spacing.lg }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl, alignItems: 'center' },
  ringWrap: { marginTop: spacing.lg },
  ringCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  elapsed: { fontSize: 40, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  elapsedLabel: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  status: { fontSize: 15, fontWeight: '600', color: colors.text, textAlign: 'center', marginTop: spacing.xl },
  startedAt: { fontSize: 13, color: colors.textSecondary, marginTop: spacing.xs },
  intro: { fontSize: 15, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
  protocol: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  protocolActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  protocolLabel: { fontSize: 18, fontWeight: '800', color: colors.text },
  protocolHint: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.textTertiary, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
});
