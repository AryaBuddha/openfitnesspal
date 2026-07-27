import React, { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button } from '../components/ui';
import { Field, Input } from '../components/forms';
import { Icon } from '../components/icons';
import { colors, radius, shadow, spacing } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { runSync, useSyncStatus } from '../lib/sync';

export default function Account() {
  const auth = useAuth();
  const sync = useSyncStatus();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const withBusy = async (fn: () => Promise<{ error?: string } | void>) => {
    setBusy(true);
    try {
      const res = await fn();
      if (res && 'error' in res && res.error) Alert.alert('Sign-in', res.error);
      return res;
    } finally {
      setBusy(false);
    }
  };

  const sendLink = () =>
    withBusy(async () => {
      const res = await auth.signInWithMagicLink(email.trim());
      if (!res.error) setOtpSent(true);
      return res;
    });

  const verify = () =>
    withBusy(async () => auth.verifyOtp(email.trim(), otp.trim()));

  // -------------------- Not configured --------------------
  if (!auth.configured) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Account" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.infoCard}>
            <Icon name="info" size={22} color={colors.primary} />
            <Text style={styles.infoTitle}>Cloud sync not set up yet</Text>
            <Text style={styles.infoText}>
              Your data is saved safely on this device. Once cloud sync is configured, you'll be able to sign in and back up
              your diary across devices.
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // -------------------- Signed in --------------------
  if (auth.session) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Account" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}>
                <Icon name="user" size={28} color={colors.textInverse} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.email}>{auth.isGuest ? 'Guest account' : auth.user?.email}</Text>
                <Text style={styles.sub}>{auth.isGuest ? 'Sign in to keep your data safe' : 'Signed in · syncing'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.syncRow}>
              <Icon name="sync" size={20} color={sync.syncing ? colors.primary : colors.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.syncLabel}>{sync.syncing ? 'Syncing…' : 'Cloud sync'}</Text>
                <Text style={styles.syncSub}>
                  {sync.lastError ? `Error: ${sync.lastError}` : sync.lastSyncAt ? `Last synced ${new Date(sync.lastSyncAt).toLocaleString()}` : 'Not synced yet'}
                </Text>
              </View>
              {sync.syncing ? <ActivityIndicator color={colors.primary} /> : null}
            </View>
            <Button title="Sync now" variant="secondary" onPress={() => runSync()} style={{ marginTop: spacing.md }} />
          </View>

          <Button title="Sign Out" variant="danger" onPress={() => auth.signOut()} />
        </ScrollView>
      </View>
    );
  }

  // -------------------- Signed out --------------------
  return (
    <View style={styles.container}>
      <ScreenHeader title="Sign In" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Back up & sync your data</Text>
        <Text style={styles.subheading}>Sign in to save your diary to the cloud and access it on any device. It's free.</Text>

        {/* Magic link */}
        <View style={styles.card}>
          {!otpSent ? (
            <>
              <Field label="Email">
                <Input
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </Field>
              <Button title="Email me a sign-in link" onPress={sendLink} loading={busy} disabled={!email.includes('@')} />
            </>
          ) : (
            <>
              <Text style={styles.otpNote}>
                Check your email ({email}) and tap the sign-in link to finish. If you received a code instead, enter it below.
              </Text>
              <Field label="Code (optional)">
                <Input value={otp} onChangeText={setOtp} placeholder="123456" keyboardType="number-pad" maxLength={6} />
              </Field>
              <Button title="Verify Code" onPress={verify} loading={busy} disabled={otp.length < 6} />
              <Pressable onPress={() => setOtpSent(false)} style={{ marginTop: spacing.md }}>
                <Text style={styles.link}>Use a different email</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* OAuth */}
        <Pressable style={styles.oauthBtn} onPress={() => withBusy(auth.signInWithGoogle)}>
          <Text style={styles.oauthG}>G</Text>
          <Text style={styles.oauthText}>Continue with Google</Text>
        </Pressable>
        {Platform.OS === 'ios' && (
          <Pressable style={[styles.oauthBtn, styles.appleBtn]} onPress={() => withBusy(auth.signInWithApple)}>
            <Text style={[styles.oauthText, { color: colors.textInverse }]}> Continue with Apple</Text>
          </Pressable>
        )}

        <Pressable style={styles.guestBtn} onPress={() => withBusy(auth.signInAsGuest)}>
          <Text style={styles.guestText}>Continue as guest</Text>
        </Pressable>
        <Text style={styles.disclaimer}>Guest accounts sync to the cloud but can't be recovered if you lose this device. You can upgrade to a full account anytime.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xxl },
  heading: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: spacing.lg },
  subheading: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.lg, paddingHorizontal: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, ...shadow.card },
  infoCard: { backgroundColor: colors.primaryLight, borderRadius: radius.lg, padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  infoTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  infoText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  email: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  syncLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  syncSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  otpNote: { fontSize: 14, color: colors.textSecondary, marginBottom: spacing.md },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.md },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { fontSize: 13, color: colors.textTertiary },
  oauthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  appleBtn: { backgroundColor: '#000', borderColor: '#000' },
  oauthG: { fontSize: 18, fontWeight: '800', color: '#4285F4' },
  oauthText: { fontSize: 16, fontWeight: '700', color: colors.text },
  guestBtn: { alignItems: 'center', paddingVertical: spacing.md },
  guestText: { fontSize: 15, fontWeight: '600', color: colors.primary },
  link: { color: colors.primary, fontWeight: '600', textAlign: 'center' },
  disclaimer: { fontSize: 12, color: colors.textTertiary, textAlign: 'center', marginTop: spacing.sm },
});
