/**
 * Paleta de colores para ARQ-Metabólica-MX
 * Temática: salud, arquitectura preventiva, naturaleza
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1A1A2E',
    textSecondary: '#6B7280',
    background: '#F8FAFB',
    surface: '#FFFFFF',
    surfaceSecondary: '#F0F5F3',
    tint: '#0F4C3A',
    tintSecondary: '#0D7377',
    accent: '#E8B931',
    success: '#22C55E',
    warning: '#F59E0B',
    danger: '#EF4444',
    icon: '#6B7280',
    border: '#E5E7EB',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: '#0F4C3A',
    // Niveles de riesgo IARRI
    riskLow: '#22C55E',
    riskMedium: '#F59E0B',
    riskHigh: '#EF4444',
    // Gradient colors
    gradientStart: '#0F4C3A',
    gradientEnd: '#0D7377',
  },
  dark: {
    text: '#F3F4F6',
    textSecondary: '#9CA3AF',
    background: '#0D1117',
    surface: '#161B22',
    surfaceSecondary: '#1C2432',
    tint: '#34D399',
    tintSecondary: '#22D3EE',
    accent: '#FBBF24',
    success: '#34D399',
    warning: '#FBBF24',
    danger: '#F87171',
    icon: '#9CA3AF',
    border: '#2D3748',
    tabIconDefault: '#6B7280',
    tabIconSelected: '#34D399',
    // Niveles de riesgo IARRI
    riskLow: '#34D399',
    riskMedium: '#FBBF24',
    riskHigh: '#F87171',
    // Gradient colors
    gradientStart: '#064E3B',
    gradientEnd: '#0E4A5A',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// Ponderaciones IARRI (exportadas para uso en UI)
export const IARRI_WEIGHTS = {
  alpha: 0.20, // Acceso a Verde
  beta: 0.25,  // Caminabilidad
  gamma: 0.15, // Equipamiento Deportivo
  delta: 0.20, // Entorno Alimentario de Riesgo
  epsilon: 0.15, // Marginación
};

export const IARRI_THRESHOLDS = {
  low: 0.33,
  medium: 0.66,
};
