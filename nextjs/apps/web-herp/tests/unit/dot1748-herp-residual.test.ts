import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpFallbackCellValue, herpFallbackColumnKeys,
} from '@/lib/herp-grid-fallback';

/**
 * dot-1748 (xếp chồng dot-1741): residual verify dot-1731 mục 2 —
 * YyQueryView là lưới cuối còn render cột tường minh exact
 * r[c.key] trong khi HerpViews đã qua herpFallbackCellValue từ
 * dot-1731. Cột YY khai khóa viết hoa gốc (DDLX/PM/GG/CGSL) nên
 * dòng chỉ mang biến thể casing (ddlx/pm/gg/cgsl) trống ô dù có
 * giá trị. Nay ô YY (lưới chính + chi tiết YY155/158 dùng chung
 * YyTable) qua cùng helper: exact thắng, null/0 tường minh giữ
 * nguyên, chỉ hiển thị. Param lấy chi tiết row[param] giữ exact
 * — không case-fold khóa gửi đi. Không đụng kho/tra-ve, Shell.
 */
describe('dot-1748 Herp residual ô YY biến thể casing', () => {
  it('biến thể casing của khóa YY viết hoa hiện giá trị', () => {
    const row = { ddlx: '1', pm: 'Bông gòn', gg: '10ml', cgsl: 5 };
    expect(herpFallbackCellValue(row, 'DDLX')).toBe('1');
    expect(herpFallbackCellValue(row, 'PM')).toBe('Bông gòn');
    expect(herpFallbackCellValue(row, 'GG')).toBe('10ml');
    expect(herpFallbackCellValue(row, 'CGSL')).toBe(5);
  });

  it('exact thắng biến thể, null/0 tường minh không bị ghi đè', () => {
    expect(herpFallbackCellValue({ PM: 'A', pm: 'B' }, 'PM')).toBe('A');
    expect(herpFallbackCellValue({ PM: null, pm: 'B' }, 'PM')).toBeNull();
    expect(herpFallbackCellValue({ CGSL: 0, cgsl: 5 }, 'CGSL')).toBe(0);
    expect(herpFallbackCellValue({ SFJJ: '', sfjj: '1' }, 'SFJJ')).toBe('');
  });

  it('vắng khóa trả undefined, không khớp prefix', () => {
    expect(herpFallbackCellValue({ PM: 'A' }, 'GG')).toBeUndefined();
    expect(herpFallbackCellValue({ PMX: 'A' }, 'PM')).toBeUndefined();
    expect(herpFallbackCellValue({}, 'DDLX')).toBeUndefined();
  });

  it('wiring: YyTable qua helper đúng 1 chỗ, param chi tiết giữ exact; exact13 không vỡ', () => {
    const yy = readFileSync(
      join(process.cwd(), 'src/components/YyQueryView.tsx'),
      'utf8',
    );
    expect(yy).toContain(
      "import { herpFallbackCellValue } from '@/lib/herp-grid-fallback';",
    );
    expect(yy.match(/cell\(c, herpFallbackCellValue\(r, c\.key\)\)/g))
      .toHaveLength(1);
    expect(yy).not.toContain('cell(c, r[c.key])');
    // Khóa gửi đi lấy chi tiết YY155/158 không case-fold.
    expect(yy).toContain("String(row[param] ?? '').trim()");
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
