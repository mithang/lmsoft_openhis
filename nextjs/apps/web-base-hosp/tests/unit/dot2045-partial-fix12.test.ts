import { describe, expect, it } from 'vitest';
import { cellText } from '@/components/CatalogClient';

/** dot-2045 partial-fix12: ô 'keys' cắt 150 ký tự phải báo tổng mục (như CIS dot-2044). */
describe('dot-2045 BaseHosp catalog keys không cắt im lặng', () => {
  it('chuỗi key dài gắn tổng số mục, ngắn giữ nguyên', () => {
    const many: Record<string, number> = {};
    for (let i = 0; i < 40; i += 1) many[`key-${String(i).padStart(2, '0')}-abcdef`] = i;
    const text = cellText(many, 'keys');
    expect(text).toContain('… (tổng 40 mục)');
    expect(cellText({ a: 1, b: 2 }, 'keys')).toBe('a, b');
  });
});
