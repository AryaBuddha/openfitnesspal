import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { showAlert } from '../../lib/alert';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Button } from '../../components/ui';
import { Icon } from '../../components/icons';
import { colors, radius, spacing } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { mealForNow } from '../../lib/useDayData';
import { lookupBarcode } from '../../lib/api/openfoodfacts';
import { getCachedFoodByBarcode, getCustomFoodByBarcode } from '../../lib/db/foods';
import type { MealKey } from '../../lib/types';

export default function ScanScreen() {
  const { selectedDate } = useApp();
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const meal = (params.meal as MealKey) || mealForNow();
  const date = params.date || selectedDate;

  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const lastCode = useRef<string>('');

  const onScanned = async ({ data }: { data: string }) => {
    if (busy || data === lastCode.current) return;
    lastCode.current = data;
    setBusy(true);
    try {
      // Check local sources first (offline + custom foods), then Open Food Facts.
      const local = (await getCustomFoodByBarcode(data)) || (await getCachedFoodByBarcode(data));
      const food = local || (await lookupBarcode(data));
      if (food) {
        router.replace({ pathname: '/food/add', params: { food: JSON.stringify(food), meal, date } });
      } else {
        showAlert(
          'Not found',
          `No product matched barcode ${data}. Create it as a custom food?`,
          [
            { text: 'Try again', style: 'cancel', onPress: () => { lastCode.current = ''; setBusy(false); } },
            {
              text: 'Create',
              onPress: () => router.replace({ pathname: '/food/create', params: { barcode: data, meal, date } }),
            },
          ],
        );
      }
    } catch {
      showAlert('Lookup failed', 'Check your connection and try again.', [
        { text: 'OK', onPress: () => { lastCode.current = ''; setBusy(false); } },
      ]);
    }
  };

  // Browser camera access needs a secure context (HTTPS or localhost).
  const cameraSupported =
    typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  if (!cameraSupported) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Scan Barcode" />
        <View style={styles.center}>
          <Icon name="camera" size={56} color={colors.textTertiary} />
          <Text style={styles.permTitle}>Camera not available</Text>
          <Text style={styles.permText}>
            Your browser can't access the camera here. Make sure the app is served over HTTPS, or search for foods
            instead.
          </Text>
          <Button
            title="Search manually"
            onPress={() => router.replace({ pathname: '/food/search', params: { meal, date } })}
            style={{ marginTop: spacing.lg, alignSelf: 'stretch' }}
          />
        </View>
      </View>
    );
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Scan Barcode" />
        <View style={styles.center}>
          <Icon name="camera" size={56} color={colors.textTertiary} />
          <Text style={styles.permTitle}>Camera access needed</Text>
          <Text style={styles.permText}>Allow the camera to scan food barcodes. This stays on your device.</Text>
          <Button title="Grant Permission" onPress={requestPermission} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Scan Barcode" />
      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39'],
          }}
          onBarcodeScanned={busy ? undefined : onScanned}
        />
        <View style={styles.overlay}>
          <View style={styles.reticle} />
          <Text style={styles.hint}>
            {busy ? 'Looking up product…' : 'Point at a barcode'}
          </Text>
          {busy ? <ActivityIndicator color={colors.textInverse} style={{ marginTop: spacing.md }} /> : null}
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>Barcode scanning is 100% free here — no premium required.</Text>
        <Pressable onPress={() => router.replace({ pathname: '/food/search', params: { meal, date } })}>
          <Text style={styles.searchLink}>Search manually instead</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.background },
  permTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.lg },
  permText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
  cameraWrap: { flex: 1, overflow: 'hidden' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  reticle: {
    width: 260,
    height: 160,
    borderWidth: 3,
    borderColor: colors.textInverse,
    borderRadius: radius.lg,
    backgroundColor: 'transparent',
  },
  hint: { color: colors.textInverse, fontSize: 16, fontWeight: '600', marginTop: spacing.lg, textShadowColor: '#000', textShadowRadius: 4 },
  footer: { padding: spacing.lg, backgroundColor: colors.card, alignItems: 'center', gap: spacing.sm },
  footerText: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  searchLink: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
