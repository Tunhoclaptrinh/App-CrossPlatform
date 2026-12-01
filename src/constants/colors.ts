/**
 * Global Color Palette & Semantic Color System
 * Supports full light and dark mode schemes with rich scales.
 */

export const Palette = {
  white: '#FFFFFF',
  black: '#000000',
  // Primary (Modern Royal Blue)
  primary: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },

  // Neutral (Slate / Charcoal)
  slate: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#020617',
  },

  // Success (Emerald)
  emerald: {
    50: '#ECFDF5',
    100: '#D1FAE5',
    200: '#A7F3D0',
    500: '#10B981',
    600: '#059669',
    700: '#047857',
  },

  // Warning (Amber)
  amber: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
  },

  // Error (Rose / Red)
  rose: {
    50: '#FFF1F2',
    100: '#FFE4E6',
    200: '#FECDD3',
    500: '#F43F5E',
    600: '#E11D48',
    700: '#BE123C',
  },

  // Info / Cyan
  cyan: {
    50: '#ECFEFF',
    100: '#CFFAFE',
    500: '#06B6D4',
    600: '#0891B2',
    700: '#0E7490',
  },

  // Purple / Violet
  violet: {
    50: '#F5F3FF',
    100: '#EDE9FE',
    500: '#8B5CF6',
    600: '#7C3AED',
  },
};

export type AccentColor = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'cyan';

export interface AccentColorDefinition {
  id: AccentColor;
  name: string;
  nameVi: string;
  hex: string;
  light: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
  };
  dark: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
  };
}

export const AccentPalettes: Record<AccentColor, AccentColorDefinition> = {
  blue: {
    id: 'blue',
    name: 'Royal Blue',
    nameVi: 'Xanh Hoàng Gia',
    hex: '#2563EB',
    light: {
      primary: '#2563EB',
      primaryLight: '#DBEAFE',
      primaryDark: '#1D4ED8',
    },
    dark: {
      primary: '#1D4ED8',
      primaryLight: '#1E3A8A',
      primaryDark: '#60A5FA',
    },
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Forest',
    nameVi: 'Xanh Lục Bảo',
    hex: '#047857',
    light: {
      primary: '#047857',
      primaryLight: '#D1FAE5',
      primaryDark: '#065F46',
    },
    dark: {
      primary: '#047857',
      primaryLight: '#064E3B',
      primaryDark: '#34D399',
    },
  },
  violet: {
    id: 'violet',
    name: 'Electric Violet',
    nameVi: 'Tím Điện Biên',
    hex: '#7C3AED',
    light: {
      primary: '#7C3AED',
      primaryLight: '#EDE9FE',
      primaryDark: '#6D28D9',
    },
    dark: {
      primary: '#6D28D9',
      primaryLight: '#4C1D95',
      primaryDark: '#A78BFA',
    },
  },
  amber: {
    id: 'amber',
    name: 'Sunset Amber',
    nameVi: 'Cam Hổ Phách',
    hex: '#B45309',
    light: {
      primary: '#B45309',
      primaryLight: '#FEF3C7',
      primaryDark: '#92400E',
    },
    dark: {
      primary: '#B45309',
      primaryLight: '#78350F',
      primaryDark: '#FBBF24',
    },
  },
  rose: {
    id: 'rose',
    name: 'Crimson Rose',
    nameVi: 'Đỏ Hồng Ngọc',
    hex: '#E11D48',
    light: {
      primary: '#E11D48',
      primaryLight: '#FFE4E6',
      primaryDark: '#BE123C',
    },
    dark: {
      primary: '#BE123C',
      primaryLight: '#881337',
      primaryDark: '#FB7185',
    },
  },
  cyan: {
    id: 'cyan',
    name: 'Nordic Cyan',
    nameVi: 'Xanh Lam Bắc Âu',
    hex: '#0E7490',
    light: {
      primary: '#0E7490',
      primaryLight: '#CFFAFE',
      primaryDark: '#155E75',
    },
    dark: {
      primary: '#0E7490',
      primaryLight: '#164E63',
      primaryDark: '#22D3EE',
    },
  },
};

export const Colors = {
  light: {
    // Brand
    primary: Palette.primary[600],
    primaryLight: Palette.primary[100],
    primaryDark: Palette.primary[800],
    secondary: Palette.slate[600],
    accent: Palette.violet[500],

    // Surfaces & Backgrounds
    // Cool grey (between iOS grouped #F2F2F7 and slate) so white cards separate.
    background: '#EDF0F5',
    card: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceSubtle: Palette.slate[100],
    overlay: 'rgba(15, 23, 42, 0.5)',

    // Typography
    text: Palette.slate[900],
    textSecondary: Palette.slate[600],
    textTertiary: Palette.slate[400],
    textInverse: '#FFFFFF',

    // Borders & Dividers
    border: Palette.slate[200],
    borderLight: Palette.slate[100],
    borderStrong: Palette.slate[300],

    // Status / Feedback
    success: Palette.emerald[500],
    successLight: Palette.emerald[50],
    successText: Palette.emerald[700],

    warning: Palette.amber[500],
    warningLight: Palette.amber[50],
    warningText: Palette.amber[700],

    error: Palette.rose[500],
    errorLight: Palette.rose[50],
    errorText: Palette.rose[700],
    notification: Palette.rose[500],

    info: Palette.cyan[500],
    infoLight: Palette.cyan[50],
    infoText: Palette.cyan[700],
  },

  dark: {
    // Brand
    primary: Palette.primary[700],
    primaryLight: Palette.primary[900],
    primaryDark: Palette.primary[800],
    secondary: Palette.slate[700],
    accent: Palette.violet[500],

    // Surfaces & Backgrounds
    background: Palette.slate[950],
    card: Palette.slate[900],
    surface: Palette.slate[800],
    surfaceSubtle: Palette.slate[800],
    overlay: 'rgba(0, 0, 0, 0.75)',

    // Typography
    text: Palette.slate[50],
    textSecondary: Palette.slate[400],
    textTertiary: Palette.slate[500],
    textInverse: Palette.slate[900],

    // Borders & Dividers
    border: Palette.slate[800],
    borderLight: Palette.slate[800],
    borderStrong: Palette.slate[700],

    // Status / Feedback
    success: Palette.emerald[500],
    successLight: 'rgba(16, 185, 129, 0.15)',
    successText: Palette.emerald[200],

    warning: Palette.amber[500],
    warningLight: 'rgba(245, 158, 11, 0.15)',
    warningText: Palette.amber[200],

    error: Palette.rose[500],
    errorLight: 'rgba(244, 63, 94, 0.15)',
    errorText: Palette.rose[200],
    notification: Palette.rose[500],

    info: Palette.cyan[500],
    infoLight: 'rgba(6, 182, 212, 0.15)',
    infoText: Palette.cyan[100],
  },
};

export type ThemeColors = typeof Colors.light;