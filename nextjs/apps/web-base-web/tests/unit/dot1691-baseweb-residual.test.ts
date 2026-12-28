import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const views = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1691 — (1) fix-forward verify dot-1678 CONDITIONAL: test cũ
 * dot1626 vỡ 2 assertion thứ tự (px<zt danh-muc-thu-phi :88,
 * cxjje<zt danh-muc-thuoc :219) vì zt đầu tiên nay là searchField
 * đứng trước fields: — neo vào field bảng
 * { name: 'zt', label: 'Trạng thái' }, không nới assertion.
 * (2) residual minor dot-1678: Index gốc SysChargeItem có
 * $("#sfdl").change -> trigger btn_search (tìm ngay với keyword +
 * sfdl + zt hiện tại), FE trước phải bấm Tìm kiếm. Thêm cờ
 * autoSearch chỉ cho sfdl; zt (ChargeCategory/SysChargeItem/
 * SysMedicine) và ypflCode gốc không có change handler trigger
 * search nên không khai. Không mở flCode/badlCode/nbdlCode/
 * isKss/kssId.
 */
describe('dot-1691 sfdl tự tìm như gốc + fix-forward dot1626', () => {
  it('provenance: chỉ sfdl gốc có change trigger btn_search', () => {
    const sci = readRepo(`${views}SysChargeItem/Index.cshtml`);
    expect(sci).toContain(
      '$("#sfdl").change(function () {\n        $(\'#btn_search\').trigger(\'click\');',
    );
    expect(sci).not.toContain('$("#yxzt").change');
    const cc = readRepo(`${views}ChargeCategory/Index.cshtml`);
    expect(cc).not.toContain('$("#yxzt").change');
    const sm = readRepo(`${views}SysMedicine/Index.cshtml`);
    expect(sm).not.toContain('$("#zt").change');
    expect(sm).not.toContain('$("#ypflMc").change');
  });

  it('FE: autoSearch chỉ sfdl, client đổi là load trang 1 keyword+next', () => {
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(page.match(/autoSearch: true/g)).toHaveLength(1);
    expect(page).toContain(
      "name: 'sfdl', label: 'Nhóm thu phí lớn'",
    );
    expect(page.indexOf('autoSearch: true')).toBeLessThan(
      page.indexOf("name: 'zt', label: 'Trạng thái hiệu lực'"),
    );
    for (const p of [
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/danh-muc-thuoc/page.tsx',
    ]) {
      expect(read(p)).not.toContain('autoSearch');
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('autoSearch?: boolean;');
    expect(client).toContain('if (f.autoSearch && requireType()) {');
    expect(client).toContain('void load(1, keyword, nextSearch);');
    for (const blocked of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(page).not.toContain(`name: '${blocked}'`);
    }
  });

  it('fix-forward dot1626: neo zt field bảng, thứ tự cột giữ nguyên', () => {
    const t = read('tests/unit/dot1626-baseweb-residual.test.ts');
    expect(
      t.match(/indexOf\("\{ name: 'zt', label: 'Trạng thái' \}"\)/g),
    ).toHaveLength(2);
    expect(t).not.toContain('indexOf("name: \'zt\'")');
    const sci = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(sci.indexOf("name: 'px'")).toBeLessThan(
      sci.indexOf("{ name: 'zt', label: 'Trạng thái' }"),
    );
    const sm = read('src/app/danh-muc-thuoc/page.tsx');
    expect(sm.indexOf("name: 'cxjje'")).toBeLessThan(
      sm.indexOf("{ name: 'zt', label: 'Trạng thái' }"),
    );
  });
});
