/** Form building blocks: labeled inputs, option cards, steppers. */
import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing, typography } from '../lib/theme';

export function OptionCard({
  title,
  subtitle,
  selected,
  onPress,
  emoji,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  emoji?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.optionCard, selected && styles.optionCardSelected]}
    >
      {emoji ? <Text style={styles.optionEmoji}>{emoji}</Text> : null}
      <View style={{ flex: 1 }}>
        <Text style={[styles.optionTitle, selected && { color: colors.primary }]}>{title}</Text>
        {subtitle ? <Text style={styles.optionSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  children,
  style,
}: {
  label?: string;
  hint?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[{ marginBottom: spacing.lg }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {children}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Input({
  suffix,
  style,
  ...props
}: TextInputProps & { suffix?: string }) {
  return (
    <View style={styles.inputWrap}>
      <TextInput
        placeholderTextColor={colors.textTertiary}
        style={[styles.input, style]}
        {...props}
      />
      {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
    </View>
  );
}

/** A big centered numeric input used on quantity/goal screens. */
export function BigNumberInput({
  value,
  onChangeText,
  suffix,
  ...props
}: TextInputProps & { suffix?: string }) {
  return (
    <View style={styles.bigWrap}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="numeric"
        style={styles.bigInput}
        placeholderTextColor={colors.textTertiary}
        {...props}
      />
      {suffix ? <Text style={styles.bigSuffix}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionEmoji: {
    fontSize: 24,
  },
  optionTitle: {
    ...typography.title,
  },
  optionSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.textTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  label: {
    ...typography.bodyStrong,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: colors.text,
  },
  suffix: {
    ...typography.body,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
  },
  bigWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  bigInput: {
    fontSize: 56,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    minWidth: 120,
  },
  bigSuffix: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 12,
  },
});
