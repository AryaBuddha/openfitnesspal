/**
 * Design tokens for OpenFitnessPal.
 *
 * The palette intentionally echoes MyFitnessPal: a confident blue primary,
 * a light neutral canvas, and the familiar carbs/fat/protein macro colors.
 */

export const colors = {
  // Brand
  primary: '#0072EF',
  primaryDark: '#005AC0',
  primaryLight: '#E8F1FE',

  // Semantic
  success: '#2E7D32',
  successLight: '#E7F4E8',
  warning: '#ED6C02',
  danger: '#D32F2F',
  dangerLight: '#FDECEA',

  // Macro colors (match MFP conventions)
  carbs: '#2CB4E8',
  fat: '#8E68D6',
  protein: '#F0A93B',

  // Neutrals
  background: '#F4F6F8',
  card: '#FFFFFF',
  border: '#E3E7EB',
  divider: '#EDEFF2',

  // Text
  text: '#1A2027',
  textSecondary: '#5B6873',
  textTertiary: '#9AA5B1',
  textInverse: '#FFFFFF',

  // Misc
  overlay: 'rgba(17, 24, 33, 0.45)',
  shadow: '#000000',
  water: '#3FA9F5',
  exercise: '#E24A6E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 18, fontWeight: '600' as const, color: colors.text },
  title: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textSecondary },
  tiny: { fontSize: 11, fontWeight: '500' as const, color: colors.textTertiary },
} as const;

export const shadow = {
  card: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  floating: {
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
} as const;

export const macroColor = (macro: 'carbs' | 'fat' | 'protein') => colors[macro];
