/**
 * Tailwind preset sinh từ tokens (Web). App web dùng:
 *   import { tailwindPreset } from '@his-next/design-tokens/tailwind' — (xem README)
 * Ở Phase 0 preset export dưới dạng object thuần để app tự spread vào tailwind.config.
 */
import { tokens } from './tokens.js';

export const tailwindPreset = {
  theme: {
    extend: {
      colors: {
        brand: tokens.colors.brand,
        status: {
          success: tokens.colors.status.success,
          warning: tokens.colors.status.warning,
          danger: tokens.colors.status.danger,
          info: tokens.colors.status.info,
        },
      },
      fontFamily: { sans: tokens.typography.fontFamily.sans, mono: tokens.typography.fontFamily.mono },
      borderRadius: { sm: tokens.radius.sm, md: tokens.radius.md, lg: tokens.radius.lg, xl: tokens.radius.xl },
      boxShadow: { sm: tokens.shadow.sm, md: tokens.shadow.md, lg: tokens.shadow.lg },
      minHeight: { touch: `${tokens.touchTarget.min}px` },
      minWidth: { touch: `${tokens.touchTarget.min}px` },
    },
  },
} as const;
