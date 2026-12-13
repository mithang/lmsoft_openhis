import { describe, expect, it } from 'vitest';
import {
  A11Y_CLASSES,
  A11Y_STORAGE_KEY,
  DEFAULT_A11Y_SETTINGS,
  accessibilityClasses,
  parseAccessibilitySettings,
  sameAccessibilitySettings,
  serializeAccessibilitySettings,
} from '@/lib/accessibility';

describe('accessibility settings (#24)', () => {
  it('key localStorage có tiền tố rõ ràng sett-a11y-', () => {
    expect(A11Y_STORAGE_KEY.startsWith('sett-a11y-')).toBe(true);
  });

  it('mặc định: cỡ chữ 100%, tương phản thường, nền sáng', () => {
    expect(DEFAULT_A11Y_SETTINGS).toEqual({ fontSize: 100, contrast: 'normal', theme: 'light' });
    expect(accessibilityClasses(DEFAULT_A11Y_SETTINGS)).toEqual([]);
  });

  it('parse chuỗi JSON hợp lệ', () => {
    expect(parseAccessibilitySettings('{"fontSize":150,"contrast":"high","theme":"dark"}')).toEqual({
      fontSize: 150,
      contrast: 'high',
      theme: 'dark',
    });
  });

  it('parse object trực tiếp', () => {
    expect(parseAccessibilitySettings({ fontSize: 125 })).toEqual({
      fontSize: 125,
      contrast: 'normal',
      theme: 'light',
    });
  });

  it('giá trị sai từng field thì rơi về mặc định của field đó', () => {
    expect(parseAccessibilitySettings('{"fontSize":200,"contrast":"x","theme":"dark"}')).toEqual({
      fontSize: 100,
      contrast: 'normal',
      theme: 'dark',
    });
  });

  it('chuỗi hỏng / null / mảng / số đều về mặc định, không throw', () => {
    for (const bad of ['{không phải json', '', null, undefined, 42, [], 'null']) {
      expect(parseAccessibilitySettings(bad)).toEqual(DEFAULT_A11Y_SETTINGS);
    }
  });

  it('classes: 125% / 150% / tương phản cao / tối', () => {
    expect(accessibilityClasses({ fontSize: 125, contrast: 'normal', theme: 'light' })).toEqual(['a11y-font-125']);
    expect(accessibilityClasses({ fontSize: 150, contrast: 'normal', theme: 'light' })).toEqual(['a11y-font-150']);
    expect(accessibilityClasses({ fontSize: 100, contrast: 'high', theme: 'dark' })).toEqual([
      'a11y-high-contrast',
      'a11y-dark',
    ]);
    expect(accessibilityClasses({ fontSize: 150, contrast: 'high', theme: 'dark' })).toEqual([
      'a11y-font-150',
      'a11y-high-contrast',
      'a11y-dark',
    ]);
  });

  it('mọi class trả về đều nằm trong danh sách class đã định nghĩa', () => {
    const all = accessibilityClasses({ fontSize: 150, contrast: 'high', theme: 'dark' });
    for (const c of all) expect(A11Y_CLASSES).toContain(c);
  });

  it('serialize round-trip qua parse', () => {
    const s = { fontSize: 150 as const, contrast: 'high' as const, theme: 'dark' as const };
    expect(parseAccessibilitySettings(serializeAccessibilitySettings(s))).toEqual(s);
  });

  it('serialize làm sạch giá trị sai trước khi lưu', () => {
    const dirty = { fontSize: 999, contrast: 'x', theme: 'dark' } as unknown as Parameters<
      typeof serializeAccessibilitySettings
    >[0];
    expect(parseAccessibilitySettings(serializeAccessibilitySettings(dirty))).toEqual({
      fontSize: 100,
      contrast: 'normal',
      theme: 'dark',
    });
  });

  it('sameAccessibilitySettings so sánh đúng', () => {
    expect(sameAccessibilitySettings(DEFAULT_A11Y_SETTINGS, { ...DEFAULT_A11Y_SETTINGS })).toBe(true);
    expect(
      sameAccessibilitySettings(DEFAULT_A11Y_SETTINGS, { fontSize: 125, contrast: 'normal', theme: 'light' }),
    ).toBe(false);
  });
});
