// dot-1821: BaseHosp residual cot OrganizeId luoi Menu (xep chong
// dot-1814 2b8079cdb; verify dot-1814 PASS tinh/CONDITIONAL merge,
// khong fix-forward code, khong revert AllowEdit column/edit gate).
// Goc HOSP.Web Views/Module/Index.cshtml luoi co cot hien
//   { label: 'Chi co so hien tai khong', name: 'OrganizeId',
//     formatter: function (cellvalue) { return !!cellvalue ? "Co" : ""; } }
// sau Target truoc Description; Form.cshtml OrganizeId la input
// hidden (khong sua tay). Cac luoi ProductType/ProductUnit/
// ProductCrkfs/User goc cot OrganizeId hidden:true nen khong them
// cot o do. FE truoc thieu han cot o trang to-chuc/menu: khong
// phan biet duoc menu chung (OrganizeId rong) voi menu rieng co so.
// Nay field OrganizeId hideInForm sau Target (chi cot, khong
// form/payload nhu dot-1803) + knownFlagCellLabel OrganizeId khac
// rong -> Co, rong/null -> undefined fallback — (quy uoc FE thay
// o trong goc). Backend Module_GetTreeGridJson GetMenuListByOrg
// select * from Sys_Module (OrganizeId is null or = @orgId) +
// TreeRow serialize entity nguyen -> cot tra san, khong sua .cs.
// Gate sua/xoa goc Module (!OrganizeId + operator khong phai co so
// cap cao nhat -> "Khong co quyen sua") can ngu canh org cua
// operator, de residual rieng, dot nay khong mo gate. Exact yp
// dot1321 65 + sfxm dot1477 36 giu nguyen. Residual: Staff audit,
// zxks ScopeOrg, gate org Module. Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480/SyncYbyp/AuthToken.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { knownFlagCellLabel } from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));
const count = (src: string, needle: string) => src.split(needle).length - 1;
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1821 BaseHosp cot OrganizeId luoi Menu', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
    const strip = (src: string) =>
      src
        .split('\n')
        .map((line) => line.split('//')[0])
        .join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(names(page('he-thong/thu-vien-chung')));
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc Module cot OrganizeId hien sau Target truoc Description, form hidden, luoi khac hidden', () => {
    const idx = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Module/Index.cshtml');
    expect(idx).toContain(
      "{ label: 'Chỉ cơ sở hiện tại không', name: 'OrganizeId', width: 155, align: 'left', formatter: function (cellvalue) { return !!cellvalue ? \"Có\" : \"\"; } }",
    );
    expect(idx.indexOf("name: 'Target'")).toBeLessThan(idx.indexOf("name: 'OrganizeId'"));
    expect(idx.indexOf("name: 'OrganizeId'")).toBeLessThan(idx.indexOf("name: 'Description'"));
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Module/Form.cshtml');
    expect(form).toContain('<input type="hidden" name="OrganizeId" id="OrganizeId" />');
    for (const rel of [
      'Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductType/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductUnit/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Areas/ProductManage/Views/ProductCrkfs/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/User/Index.cshtml',
    ]) {
      expect(hosp(rel)).toContain("{ label: 'OrganizeId', name: 'OrganizeId', hidden: true }");
    }
  });

  it('FE menu field OrganizeId hideInForm sau Target truoc Icon, chi trang menu khai', () => {
    const menu = page('to-chuc/menu');
    expect(menu).toContain(
      "{ name: 'OrganizeId', label: 'Chỉ cơ sở hiện tại không', hideInForm: true }",
    );
    expect(count(menu, "name: 'OrganizeId'")).toBe(1);
    expect(menu.indexOf("name: 'Target'")).toBeLessThan(menu.indexOf("name: 'OrganizeId'"));
    expect(menu.indexOf("name: 'OrganizeId'")).toBeLessThan(menu.indexOf("name: 'Icon'"));
    expect(menu.indexOf("name: 'OrganizeId'")).toBeLessThan(menu.indexOf("name: 'Description'"));
    for (const rel of [
      'san-pham/loai-san-pham',
      'san-pham/don-vi-san-pham',
      'san-pham/phuong-thuc-nhap-xuat',
      'to-chuc/nguoi-dung',
    ]) {
      expect(page(rel)).not.toContain("name: 'OrganizeId'");
    }
  });

  it('knownFlagCellLabel OrganizeId dung formatter goc, khong anh huong AllowEdit dot-1803/1814', () => {
    expect(knownFlagCellLabel('OrganizeId', '6d5752a7-234a-403e-aa1c-df8b45d3469f')).toBe('Có');
    expect(knownFlagCellLabel('OrganizeId', '*')).toBe('Có');
    expect(knownFlagCellLabel('OrganizeId', '')).toBeUndefined();
    expect(knownFlagCellLabel('OrganizeId', null)).toBeUndefined();
    expect(knownFlagCellLabel('OrganizeId', undefined)).toBeUndefined();
    // AllowEdit giu nguyen (khong revert dot-1803/1814)
    expect(knownFlagCellLabel('AllowEdit', false)).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', true)).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: '' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: 'org-1' })).toBe('Có');
  });

  it('backend Module_GetTreeGridJson select * Sys_Module + TreeRow tra san OrganizeId', () => {
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysModuleDmnService.cs',
    );
    expect(svc).toContain('select * from Sys_Module(nolock)');
    expect(svc).toContain('(OrganizeId is null or OrganizeId = @orgId)');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs');
    expect(api).toContain('GetMenuListByOrg(Org(r))');
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysModuleEntity.cs',
    );
    expect(entity).toContain('public string OrganizeId { get; set; }');
  });
});
