import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';

/** dot-2045 partial-fix12: ô 'keys' cắt 150 ký tự phải báo tổng mục (như CIS dot-2044), cả nhánh mảng lẫn object. */
describe('dot-2045 BaseWeb catalog keys không cắt im lặng', () => {
  it('object dài gắn tổng số mục, ngắn giữ nguyên', () => {
    const many: Record<string, number> = {};
    for (let i = 0; i < 40; i += 1) many[`key-${String(i).padStart(2, '0')}-abcdef`] = i;
    expect(catalogCellText(many, 'keys')).toContain('… (tổng 40 mục)');
    expect(catalogCellText({ a: 1, b: 2 }, 'keys')).toBe('a, b');
  });

  it('mảng dài gắn tổng số mục sau dedupe, ngắn giữ nguyên', () => {
    const items = Array.from({ length: 40 }, (_, i) => ({
      code: `code-${String(i).padStart(2, '0')}-abcdef`,
    }));
    expect(catalogCellText(items, 'keys')).toContain('… (tổng 40 mục)');
    expect(catalogCellText([{ code: 'a' }, { code: 'b' }], 'keys')).toBe('a, b');
  });
});
