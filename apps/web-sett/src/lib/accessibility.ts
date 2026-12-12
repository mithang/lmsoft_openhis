/**
 * Chế độ trợ năng — tính năng #24 (Sett dot-18).
 * Thuần client-side (CSS + ARIA + localStorage), KHÔNG cần API, không chạm
 * dữ liệu bệnh nhân, không endpoint mới (nghiên cứu đợt 4 §3 #24; pattern
 * S8 WCAG 2.1 AA + S9 lớp trợ năng 100% client-side + S10 hướng dẫn BN).
 *
 * File này là pure (không chạm DOM/window) để unit test được: parse/validate
 * settings, serialize, và tính class CSS áp lên <html>. Việc đọc/ghi
 * localStorage + áp class lên document.documentElement nằm ở
 * AccessibilityToolbar (client component) + script pre-paint ở layout.tsx.
 */

export type FontSizeOption = 100 | 125 | 150;
export type ContrastOption = 'normal' | 'high';
export type ThemeOption = 'light' | 'dark';

export interface AccessibilitySettings {
  fontSize: FontSizeOption;
  contrast: ContrastOption;
  theme: ThemeOption;
}

/** Key localStorage — tiền tố rõ ràng, chỉ lưu lựa chọn trợ năng. */
export const A11Y_STORAGE_KEY = 'sett-a11y-settings';

export const DEFAULT_A11Y_SETTINGS: AccessibilitySettings = {
  fontSize: 100,
  contrast: 'normal',
  theme: 'light',
};

export const FONT_SIZE_OPTIONS: { value: FontSizeOption; label: string }[] = [
  { value: 100, label: '100% — mặc định' },
  { value: 125, label: '125% — lớn' },
  { value: 150, label: '150% — rất lớn' },
];

/** Mọi class CSS mà tính năng này có thể gắn lên <html> (xem globals.css). */
export const A11Y_CLASSES = ['a11y-font-125', 'a11y-font-150', 'a11y-high-contrast', 'a11y-dark'] as const;

function isFontSize(v: unknown): v is FontSizeOption {
  return v === 100 || v === 125 || v === 150;
}

function isContrast(v: unknown): v is ContrastOption {
  return v === 'normal' || v === 'high';
}

function isTheme(v: unknown): v is ThemeOption {
  return v === 'light' || v === 'dark';
}

/**
 * Parse settings từ localStorage (chuỗi JSON) hoặc object bất kỳ.
 * Giá trị sai/khuyết từng field thì rơi về mặc định của field đó — không
 * bao giờ throw, không bao giờ trả về settings hỏng.
 */
export function parseAccessibilitySettings(raw: unknown): AccessibilitySettings {
  let obj: unknown = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) as unknown;
    } catch {
      return { ...DEFAULT_A11Y_SETTINGS };
    }
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
    return { ...DEFAULT_A11Y_SETTINGS };
  }
  const o = obj as Record<string, unknown>;
  return {
    fontSize: isFontSize(o.fontSize) ? o.fontSize : DEFAULT_A11Y_SETTINGS.fontSize,
    contrast: isContrast(o.contrast) ? o.contrast : DEFAULT_A11Y_SETTINGS.contrast,
    theme: isTheme(o.theme) ? o.theme : DEFAULT_A11Y_SETTINGS.theme,
  };
}

export function serializeAccessibilitySettings(settings: AccessibilitySettings): string {
  return JSON.stringify(parseAccessibilitySettings(settings));
}

/** Class CSS áp lên <html> cho một bộ settings (rỗng = mặc định). */
export function accessibilityClasses(settings: AccessibilitySettings): string[] {
  const s = parseAccessibilitySettings(settings);
  const classes: string[] = [];
  if (s.fontSize === 125) classes.push('a11y-font-125');
  if (s.fontSize === 150) classes.push('a11y-font-150');
  if (s.contrast === 'high') classes.push('a11y-high-contrast');
  if (s.theme === 'dark') classes.push('a11y-dark');
  return classes;
}

/** Hai bộ settings có khác nhau không (để khỏi ghi localStorage thừa). */
export function sameAccessibilitySettings(a: AccessibilitySettings, b: AccessibilitySettings): boolean {
  return (
    parseAccessibilitySettings(a).fontSize === parseAccessibilitySettings(b).fontSize &&
    parseAccessibilitySettings(a).contrast === parseAccessibilitySettings(b).contrast &&
    parseAccessibilitySettings(a).theme === parseAccessibilitySettings(b).theme
  );
}
