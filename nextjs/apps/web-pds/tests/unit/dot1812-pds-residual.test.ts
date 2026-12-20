import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1812 (stacked dot-1807 3ddf60933; verify-1807 CONDITIONAL
 * PASS xuất hiện trong vòng — fix-forward pdscy ở cuối file:
 * footerSum parse số dẫn đầu chuỗi kèm đơn vị như getCol gốc +
 * khóa nguồn SQL) — lưới thuoc-sap-het-han
 * đủ 10 cột hiển thị colModel ExpiredDateManage đúng thứ tự/nhãn:
 * ypdm/ypmc/gg/dw/ycmc/slStr/lsjdjdw/yxq/pc/ph. Trước chỉ 7 cột,
 * thiếu dw 'Đơn vị', lsjdjdw 'Giá bán lẻ', pc 'Lô' và ph đứng
 * trước yxq/ycmc cuối lưới nên không đối chiếu được đơn vị, giá
 * lẻ, lô khi sửa hạn dùng theo dòng. SQL GetStockExpiredSearch
 * select s.bmdw dw + lsjdjdw + pc/ph và DrugExpiredInfoVEntity có
 * đủ field nên không sửa backend. Cột hidden gốc kcId/createtime
 * không thêm (kcId vẫn rowKey/rowAction UpdateExpired); gốc
 * không formatter toFixed nên không money2 (tổng portal giữ
 * đúng 23 cột dot-1787). Không đụng Shell/HO71/#106/gys/
 * zsm-sfcl inline, dot-1304 DROP giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const COLS: Array<[string, string]> = [
  ['ypdm', 'Mã thuốc'],
  ['ypmc', 'Tên thuốc'],
  ['gg', 'Quy cách thuốc'],
  ['dw', 'Đơn vị'],
  ['ycmc', 'Nơi sản xuất thuốc'],
  ['slStr', 'Số lượng tồn kho'],
  ['lsjdjdw', 'Giá bán lẻ'],
  ['yxq', 'Hạn sử dụng'],
  ['pc', 'Lô'],
  ['ph', 'Số lô'],
];

describe('dot-1812 PDS cột thuoc-sap-het-han đủ 10 cột gốc ExpiredDateManage', () => {
  it('gốc: colModel 10 cột hiển thị đúng thứ tự/nhãn, kcId/createtime hidden, không toFixed', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDateManage.cshtml',
    );
    let at = -1;
    for (const [key, label] of COLS) {
      const lit = `{ label: '${label}', name: '${key}'`;
      const idx = view.indexOf(lit);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
    expect(view).toContain(
      "{ label: 'Đơn vị', name: 'dw', width: 60, align: 'center' }",
    );
    expect(view).toContain("{ label: 'Tồn khoId', name: 'kcId', width: 100, align: 'left', hidden: true }");
    expect(view).toContain("{ label: 'Thời gian tạo', name: 'createtime', width: 100, align: 'left', hidden: true }");
    // Gốc không formatter toFixed -> không money2.
    expect(view).not.toContain('toFixed');
  });

  it('SQL/entity: GetStockExpiredSearch select dw/lsjdjdw/pc/ph, entity đủ field', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
    );
    const start = svc.indexOf('public IList<DrugExpiredInfoVEntity> GetStockExpiredSearch');
    const sql = svc.slice(start, svc.indexOf('#endregion', start));
    expect(sql).toContain('s.bmdw dw');
    expect(sql).toContain('lsjdjdw');
    expect(sql).toContain('LTRIM(RTRIM(s.pc)) pc');
    expect(sql).toContain('LTRIM(RTRIM(s.ph)) ph');

    const entity = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/V/DrugExpiredInfoVEntity.cs',
    );
    for (const key of ['dw', 'lsjdjdw', 'pc', 'ph', 'ycmc', 'slStr']) {
      expect(entity, key).toContain(`public string ${key} { get; set; }`);
    }
  });

  it('FE: 10 cột đúng thứ tự/nhãn, không cột hidden/sccj/kcslStr, endpoint/rowAction giữ nguyên', () => {
    const page = readApp('src/app/thuoc-sap-het-han/page.tsx');
    let at = -1;
    for (const [key, label] of COLS) {
      const lit = `{ key: '${key}', header: '${label}'`;
      const idx = page.indexOf(lit);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
    expect(page).toContain("{ key: 'dw', header: 'Đơn vị', align: 'center' }");
    expect(page).toContain("{ key: 'slStr', header: 'Số lượng tồn kho', align: 'right' }");
    expect(page).not.toContain("{ key: 'kcId', header:");
    expect(page).not.toContain("{ key: 'createtime', header:");
    expect(page).not.toContain("{ key: 'sccj'");
    expect(page).not.toContain("{ key: 'kcslStr'");
    expect(page).not.toContain(`format: 'money2'`);
    // Endpoint/filter/rowKey/rowAction giữ nguyên.
    expect(page).toContain(
      `listEndpoint: '/api/DrugStockSearch/GetStockExpiredSearchByPage', paged: true`,
    );
    expect(page).toContain(`rowKey: 'kcId'`);
    expect(page).toContain(`endpoint: '/api/DrugStockSearch/UpdateExpired'`);
    expect(page).toContain(`searchPlaceholder: 'Mã/tên thuốc'`);
  });

  it('fix-forward verify-1807: footerSum parse số dẫn đầu pdscy kèm đơn vị như getCol gốc', () => {
    // Nguồn SQL: pdscy là chuỗi số lượng kèm đơn vị, không phải số thuần.
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain(
      '(select dbo.[f_getYfbmYpComplexYpSlandDw]((pdxxmx.Sjsl-pdxxmx.Llsl),@yfbmCode,yp.ypcode,@OrganizeId)) pdscy',
    );
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      "const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : Number.NaN;",
    );
    expect(panel).toContain('if (Number.isFinite(n)) sum += n;');
    // Ngữ nghĩa parseFloat như getCol: số dẫn đầu của chuỗi kèm
    // đơn vị/âm được cộng, null/rỗng/không số dẫn đầu bỏ qua.
    const mirror = (vals: unknown[]) =>
      vals.reduce<number>((sum, v) => {
        const n =
          typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : Number.NaN;
        return Number.isFinite(n) ? sum + n : sum;
      }, 0);
    expect(mirror(['2 hộp 5 viên', '-1 hộp', '0 viên', '3'])).toBe(4);
    expect(mirror([null, '', 'hộp', undefined, 1.5, '2.5'])).toBe(4);
    expect(mirror(['-2 hộp', '-3 viên'])).toBe(-5);
  });
});
