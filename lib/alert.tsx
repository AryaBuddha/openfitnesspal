/**
 * Cross-screen alert dialogs for the web app.
 *
 * React Native's `Alert.alert` is a no-op on react-native-web, so this module
 * provides a drop-in replacement with the same call signature, rendered as a
 * themed modal dialog. Mount `<AlertHost />` once (in the root layout), then
 * call `showAlert(title, message, buttons)` from anywhere.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, spacing } from './theme';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertRequest {
  title: string;
  message?: string;
  buttons: AlertButton[];
}

type Listener = (req: AlertRequest | null) => void;

let listener: Listener | null = null;
let pending: AlertRequest | null = null;

/** Drop-in replacement for `Alert.alert(title, message?, buttons?)`. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  const req: AlertRequest = {
    title,
    message,
    buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
  };
  if (listener) listener(req);
  else pending = req;
}

/** Renders the currently active alert (if any). Mount once at the app root. */
export function AlertHost() {
  const [req, setReq] = useState<AlertRequest | null>(null);

  useEffect(() => {
    listener = setReq;
    if (pending) {
      setReq(pending);
      pending = null;
    }
    return () => {
      listener = null;
    };
  }, []);

  if (!req) return null;

  const dismiss = () => setReq(null);
  const cancelButton = req.buttons.find((b) => b.style === 'cancel');

  const press = (b: AlertButton) => {
    dismiss();
    b.onPress?.();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismiss}>
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (cancelButton) press(cancelButton);
        }}
      >
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Text style={styles.title}>{req.title}</Text>
          {req.message ? <Text style={styles.message}>{req.message}</Text> : null}
          <View style={[styles.buttons, req.buttons.length > 2 && styles.buttonsStacked]}>
            {req.buttons.map((b, i) => {
              const isPrimary = b.style !== 'cancel' && b.style !== 'destructive';
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => press(b)}
                  style={({ pressed }) => [
                    styles.button,
                    isPrimary && styles.buttonPrimary,
                    b.style === 'destructive' && styles.buttonDestructive,
                    req.buttons.length <= 2 && { flex: 1 },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      isPrimary && styles.buttonTextPrimary,
                      b.style === 'destructive' && styles.buttonTextDestructive,
                    ]}
                  >
                    {b.text}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    ...shadow.floating,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  message: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  buttonsStacked: { flexDirection: 'column' },
  button: {
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.divider,
  },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonDestructive: { backgroundColor: colors.dangerLight },
  buttonText: { fontSize: 15, fontWeight: '700', color: colors.text },
  buttonTextPrimary: { color: colors.textInverse },
  buttonTextDestructive: { color: colors.danger },
});
