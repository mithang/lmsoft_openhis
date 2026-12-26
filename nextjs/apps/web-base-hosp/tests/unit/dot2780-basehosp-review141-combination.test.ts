import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  COMBINATION_CATALOG_FAKE_ROWS,
  COMBINATION_YIBAO_RESIDUAL,
  catalogFallbackMode,
  combinationRowIsZzfake,
  filterCombinationCatalogFakeRows,
} from '@/lib/combination-fake-catalog';

/**
 * dot-2780 (review141 slice5) A021 Combination/CatalogComparison.
 * Gốc: lưới GetMldzxxlist type 101/102/201/301 (name/code/gjybdm/
 * gg/isdz, rowNum 16) + nút Tải lên/Thu hồi POST thẳng YiBao
 * 127.0.0.1:33333 CatalogComparison3301/3302 (chưa tích hợp VN);
 * lưới BHYT/đối mã trong view bị comment. Residual ma trận: 502
 * vendor Dzcf thiếu zt + YiBao chưa tích hợp + 0 dòng demo.
 * decisions-vn-group34 mục 7: fake ZZFAKE đánh dấu rõ, không trình
 * fake như thật, ghi chờ vendor/production; YiBao ngoài phạm vi
 * VN, production thay cổng giám định BHYT BHXH.
 */
const appRoot = resolve(__dirname, '../..');
const client = readFileSync(
  resolve(appRoot, 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
  'utf8',
);
const config = readFileSync(
  resolve(appRoot, 'src/app/to-chuc/to-hop/combination-config.ts'),
  'utf8',
);

describe('dot2780 A021 catalog BHYT fake/fallback trung thực', () => {
  it('mọi dòng fake chứa ZZFAKE ở mã+tên+mã BHYT, đủ 4 type gốc', () => {
    expect(COMBINATION_CATALOG_FAKE_ROWS.length).toBeGreaterThanOrEqual(4);
    for (const type of ['101', '102', '201', '301']) {
      expect(
        COMBINATION_CATALOG_FAKE_ROWS.some((r) => r.type === type),
      ).toBe(true);
    }
    for (const row of COMBINATION_CATALOG_FAKE_ROWS) {
      expect(row.code).toContain('ZZFAKE');
      expect(row.name).toContain('ZZFAKE');
      expect(row.gjybdm).toContain('ZZFAKE');
      expect(['Đã đối chiếu', 'Chưa đối chiếu']).toContain(row.isdz);
      expect(combinationRowIsZzfake({ ...row })).toBe(true);
    }
  });

  it('lọc fake đúng type + keyword như GetMldzxxlist gốc, type lạ rỗng', () => {
    expect(filterCombinationCatalogFakeRows('101', '').length).toBeGreaterThan(0);
    expect(
      filterCombinationCatalogFakeRows('101', '').every((r) => r.type === '101'),
    ).toBe(true);
    const one = filterCombinationCatalogFakeRows('101', 'ZZFAKE')[0];
    expect(filterCombinationCatalogFakeRows('101', one.code)).toEqual([one]);
    expect(filterCombinationCatalogFakeRows('999', '')).toEqual([]);
    expect(filterCombinationCatalogFakeRows('101', 'khong-ton-tai-2780')).toEqual([]);
  });

  it('chỉ lỗi tải mới fallback fake; rỗng thật giữ rỗng trung thực', () => {
    expect(catalogFallbackMode({ loading: true, error: '', total: null })).toBe('loading');
    expect(catalogFallbackMode({ loading: false, error: 'Lỗi 502', total: null })).toBe('fake-fallback');
    expect(catalogFallbackMode({ loading: false, error: '', total: 0 })).toBe('empty-honest');
    expect(catalogFallbackMode({ loading: false, error: '', total: 3 })).toBe('real');
    expect(catalogFallbackMode({ loading: false, error: '', total: null })).toBe('loading');
  });

  it('nhận diện ZZFAKE trong dòng API thật để gắn nhãn, không gắn dòng thật', () => {
    expect(combinationRowIsZzfake({ name: 'ZZFAKE139 Thuốc mẫu' })).toBe(true);
    expect(combinationRowIsZzfake({ code: 'ZZFAKE-1', name: 'x' })).toBe(true);
    expect(combinationRowIsZzfake({ name: 'Paracetamol 500mg', code: 'YP01' })).toBe(false);
    expect(combinationRowIsZzfake({})).toBe(false);
    expect(combinationRowIsZzfake({ name: 123, nested: { a: 'ZZFAKE' } })).toBe(false);
  });

  it('residual YiBao/vendor ghi rõ chờ production BHXH, không hứa đã tích hợp', () => {
    expect(COMBINATION_YIBAO_RESIDUAL).toContain('YiBao');
    expect(COMBINATION_YIBAO_RESIDUAL).toContain('BHXH');
    expect(COMBINATION_YIBAO_RESIDUAL).toContain('ZZFAKE');
  });

  it('UI: fallback chỉ tab danh-muc khi lỗi, nhãn giả + nút YiBao disabled có lý do', () => {
    expect(client).toContain('combination-fake-catalog');
    expect(client).toContain('fake-fallback');
    expect(client).toContain('Dữ liệu giả ZZFAKE');
    expect(client).toContain('không phải danh mục BHYT thật');
    // Không gọi thẳng YiBao 33333 / không nút tải lên sống giả.
    expect(client).not.toContain('33333');
    expect(client).not.toContain('CatalogComparison3301');
    expect(config).toContain('ZZFAKE');
  });
});
