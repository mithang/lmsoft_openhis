/**
 * Token map cho Mobile (Gluestack UI + NativeWind) — cùng 1 nguồn tokens.
 * Gluestack theme ở app mobile sẽ import map này thay vì hardcode màu.
 * TODO (P2): kiểm chứng tên key theme của Gluestack UI v2 khi dựng app mobile.
 */
import { tokens } from './tokens.js';

export const gluestackTokens = {
  colors: {
    primary: tokens.colors.brand,
    background: tokens.colors.surface.page,
    surface: tokens.colors.surface.card,
    text: tokens.colors.text.primary,
    textSecondary: tokens.colors.text.secondary,
    border: tokens.colors.border.subtle,
    success: tokens.colors.status.success.fg,
    warning: tokens.colors.status.warning.fg,
    error: tokens.colors.status.danger.fg,
    info: tokens.colors.status.info.fg,
  },
  radii: tokens.radius,
  space: tokens.spacing,
} as const;
