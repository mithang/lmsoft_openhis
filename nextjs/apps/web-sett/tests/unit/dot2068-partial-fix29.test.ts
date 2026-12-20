import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { settCatalogColumns } from '@/lib/sett-catalog-columns';

/**
 * dot-2068 partial-fix29 (residual verify63): SettParityPanel
 * String(submitted?.catalog ?? '') biến mảng ['rybl21'] thành loại
 * catalog thật chọn cột giả, object/bool/Infinity thành khóa rác.
 * Panel truyền nguyên giá trị, lib chỉ nhận chuỗi thật.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2068 Sett catalog String guard', () => {
  it('catalog rác lùi mặc định backend, không chọn cột loại giả', () => {
    const rybl = [{ prm_ykc010: '1', prm_aac003: 'A', jylsh: 'j', dlmc: 'x', ybmc: 'y' }];
    // ['dic_sfdl'] trước đây String() -> 'dic_sfdl' chọn cột dlmc/ybmc;
    // nay rác -> mặc định yb rybl21 như catalog rỗng.
    expect(settCatalogColumns('yb', ['dic_sfdl'], rybl).map((c) => c.key))
      .toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
    expect(settCatalogColumns('yb', { catalog: 'dic_sfdl' }, rybl).map((c) => c.key))
      .toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
    expect(settCatalogColumns('yb', true, rybl).map((c) => c.key))
      .toEqual(['prm_ykc010', 'prm_aac003', 'jylsh']);
    const dept = [{ code: 'k1', name: 'Khoa', py: 'k', Description: 'mô tả' }];
    // ['duty']/'Infinity'/'NaN' -> mặc định system department (code/name/py).
    expect(settCatalogColumns('system', ['duty'], dept).map((c) => c.key)).toEqual(['code', 'name', 'py']);
    expect(settCatalogColumns('system', ' Infinity ', dept).map((c) => c.key)).toEqual(['code', 'name', 'py']);
    expect(settCatalogColumns('system', NaN, dept).map((c) => c.key)).toEqual(['code', 'name', 'py']);
    // Chuỗi thật giữ nguyên hành vi cũ.
    expect(settCatalogColumns('system', ' duty ', dept).map((c) => c.key)).toEqual(['code', 'name', 'Description']);
  });

  it('panel truyền nguyên submitted.catalog, hết String(...)', () => {
    const panel = read('src/components/SettParityPanel.tsx');
    expect(panel).toContain('settCatalogColumns(section.catalogColumns, submitted?.catalog, rows ?? [])');
    expect(panel).not.toContain('String(submitted?.catalog');
  });
});
