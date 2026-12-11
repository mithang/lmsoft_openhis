/**
 * Design tokens — NGUỒN DUY NHẤT cho Web (Tailwind) và Mobile (Gluestack).
 * Quyết theo §10.1 (nghiên cứu pattern HIS/EMR hiện đại: Epic/Cerner/Athenahealth
 * + skill healthcare-emr-patterns): màu luôn đi kèm text/icon (không dùng màu
 * đơn độc để báo trạng thái), tương phản text >= 4.5:1 (WCAG AA), touch target
 * tối thiểu 44px, trạng thái lâm sàng không được dismiss bằng toast.
 *
 * KHÔNG copy y nguyên thiết kế có bản quyền của hãng nào — chỉ học pattern.
 */
export const colors = {
  brand: {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#14b8a6',
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a',
    950: '#042f2e',
  },
  neutral: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  },
  /** Màu chữ/border chính — tất cả đạt >= 4.5:1 trên nền trắng. */
  text: { primary: '#0f172a', secondary: '#475569', muted: '#64748b', inverse: '#ffffff', link: '#0f766e' },
  surface: { page: '#f8fafc', card: '#ffffff', muted: '#f1f5f9', overlay: 'rgba(15, 23, 42, 0.5)' },
  border: { subtle: '#e2e8f0', strong: '#cbd5e1', focus: '#0d9488' },
  /** Trạng thái lâm sàng: LUÔN kèm text/icon, không bao giờ chỉ dùng màu. */
  status: {
    success: { bg: '#dcfce7', fg: '#166534', border: '#86efac' },
    warning: { bg: '#fef9c3', fg: '#854d0e', border: '#fde047' },
    danger: { bg: '#fee2e2', fg: '#991b1b', border: '#fca5a5' },
    info: { bg: '#dbeafe', fg: '#1e40af', border: '#93c5fd' },
    neutral: { bg: '#f1f5f9', fg: '#334155', border: '#cbd5e1' },
  },
} as const;

export const typography = {
  fontFamily: {
    sans: [
      'system-ui',
      '-apple-system',
      "'Segoe UI'",
      'Roboto',
      "'Be Vietnam Pro'",
      "'Noto Sans'",
      'sans-serif',
    ].join(', '),
    mono: ["ui-monospace", "'SF Mono'", "'Cascadia Code'", 'Consolas', 'monospace'].join(', '),
  },
  fontSize: { xs: '0.75rem', sm: '0.875rem', base: '1rem', lg: '1.125rem', xl: '1.25rem', '2xl': '1.5rem', '3xl': '1.875rem' },
  lineHeight: { tight: 1.25, normal: 1.5, relaxed: 1.75 },
  fontWeight: { normal: 400, medium: 500, semibold: 600, bold: 700 },
} as const;

/** Spacing: lưới 4px. */
export const spacing = { 0: '0', 1: '0.25rem', 2: '0.5rem', 3: '0.75rem', 4: '1rem', 5: '1.25rem', 6: '1.5rem', 8: '2rem', 10: '2.5rem', 12: '3rem', 16: '4rem' } as const;

export const radius = { none: '0', sm: '0.25rem', md: '0.375rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' } as const;

export const shadow = {
  sm: '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
  md: '0 4px 6px -1px rgba(15, 23, 42, 0.1), 0 2px 4px -2px rgba(15, 23, 42, 0.1)',
  lg: '0 10px 15px -3px rgba(15, 23, 42, 0.1), 0 4px 6px -4px rgba(15, 23, 42, 0.1)',
} as const;

/** A11y: touch target tối thiểu 44px (pattern EMR: 44px touch targets). */
export const touchTarget = { min: 44 } as const;

export const tokens = { colors, typography, spacing, radius, shadow, touchTarget } as const;
export type Tokens = typeof tokens;
