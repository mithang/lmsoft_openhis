import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/components/CatalogClient';

/** dot-2044 partial-fix11: ô 'keys' cắt 150 ký tự phải báo tổng mục. */
describe('dot-2044 CIS catalog keys không cắt im lặng', () => {
  it('chuỗi key dài gắn tổng số mục, ngắn giữ nguyên', () => {
    const many: Record<string, number> = {};
    for (let i = 0; i < 40; i += 1) many[`key-${String(i).padStart(2, '0')}-abcdef`] = i;
    const text = catalogCellText(many, 'keys');
    expect(text).toContain('… (tổng 40 mục)');
    expect(catalogCellText({ a: 1, b: 2 }, 'keys')).toBe('a, b');
  });
});
