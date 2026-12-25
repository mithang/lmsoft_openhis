// dot-1803: BaseHosp residual cot "Cho phep sua" AllowEdit
// (xep chong dot-1790 eb91ca41a; verify dot-1790 PASS tinh/
// CONDITIONAL merge, khong fix-forward code bat buoc, caveat enum
// 0-based/formatter luoi la dieu kien probe parent).
// Goc HOSP.Web: luoi Organize/ItemsData/SysTCMSyndrome deu co cot
// hien { label: "Cho phep sua", name: "AllowEdit" } formatter
// toggle on/off (SysDiagnosis goc hidden:true nen khong them).
// Organize sau CategoryCode truoc TelePhone, ItemsData sau Code
// truoc Description, SysTCMSyndrome sau wb truoc zt. FE truoc
// thieu han cot nay o ca 3 luoi du backend da tra/tinh duoc:
// Organize_GetTreeGridJson dat item.AllowEdit = Id != topOrgId
// (SysOrganizeVO bool), ItemsData_GetGridJson dat AllowEdit =
// OrganizeId != "*" (SysItemsDetailVO bool, BFF khong cap
// orgScope="*" cho action nay nen luon nhanh GetListByOrgId);
// SysTCMSyndrome entity khong co prop AllowEdit, formatter goc
// suy tu rowData.OrganizeId (!OrganizeId hoac "*" -> toggle-off).
// Nay 3 field hideInForm (chi cot, khong form/payload) dung vi tri
// tuong doi goc + knownFlagCellLabel AllowEdit: bool san -> Co/
// Khong, thieu value ma row co OrganizeId -> suy dung cong thuc
// goc, gia tri la/khong row -> undefined fallback. Pin dot1329
// tu-dien 7 -> 8 field cap nhat kem. Exact yp dot1321 65 + sfxm
// dot1477 36 giu nguyen. Residual: Staff audit, zxks ScopeOrg.
// Khong Shell/HO71/uploadYB/ReportUrl/role-gate1480/SyncYbyp/
// AuthToken.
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

describe('dot-1803 BaseHosp AllowEdit Cho phep sua 3 luoi', () => {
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

  it('goc 3 luoi co cot AllowEdit hien, SysDiagnosis hidden nen khong them', () => {
    const org = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Organize/Index.cshtml');
    expect(org).toContain('label: "Cho phép sửa", name: "AllowEdit", width: 95');
    expect(org.indexOf('name: \'CategoryCode\'')).toBeLessThan(org.indexOf('name: "AllowEdit"'));
    expect(org.indexOf('name: "AllowEdit"')).toBeLessThan(org.indexOf("name: 'TelePhone'"));
    const items = hosp('Newtouch.HIS.Base.HOSP.Web/Views/ItemsData/Index.cshtml');
    expect(items).toContain('label: "Cho phép sửa", name: "AllowEdit", width: 95');
    expect(items.indexOf("name: 'Code'")).toBeLessThan(items.indexOf('name: "AllowEdit"'));
    expect(items.indexOf('name: "AllowEdit"')).toBeLessThan(items.indexOf('name: "Description"'));
    const tcm = hosp('Newtouch.HIS.Base.HOSP.Web/Views/SysTCMSyndrome/Index.cshtml');
    expect(tcm).toContain('label: "Cho phép sửa", name: "AllowEdit", width: 60');
    expect(tcm).toContain(
      "return !(!!!rowData.OrganizeId || rowData.OrganizeId === '*') ? \"<i class=\\\"fa fa-toggle-on\\\"></i>\" : \"<i class=\\\"fa fa-toggle-off\\\"></i>\";",
    );
    expect(tcm.indexOf("name: 'wb'")).toBeLessThan(tcm.indexOf('name: "AllowEdit"'));
    expect(tcm.indexOf('name: "AllowEdit"')).toBeLessThan(tcm.indexOf('name: "zt"'));
    const diag = hosp('Newtouch.HIS.Base.HOSP.Web/Views/SysDiagnosis/Index.cshtml');
    expect(diag).toContain(
      'label: "Cho phép sửa", name: "AllowEdit", width: 60, align: "left",hidden: true ,',
    );
    expect(page('du-lieu-co-ban/chan-doan')).not.toContain("name: 'AllowEdit'");
  });

  it('FE 3 config: AllowEdit hideInForm dung vi tri, khong required/form', () => {
    const field = "{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }";
    const org = page('to-chuc');
    expect(org).toContain(field);
    expect(count(org, "name: 'AllowEdit'")).toBe(1);
    const orgNames = names(org);
    expect(orgNames.indexOf('CategoryCode')).toBeLessThan(orgNames.indexOf('AllowEdit'));
    expect(orgNames.indexOf('AllowEdit')).toBeLessThan(orgNames.indexOf('TelePhone'));
    const items = read(join(appRoot, 'src/components/ItemsDataByType.tsx'));
    expect(items).toContain(field);
    expect(count(items, "name: 'AllowEdit'")).toBe(1);
    const itemNames = names(items);
    // dot-2470 (review 58, A386): thứ tự cột đúng Index gốc
    // Tên/Mã/Cho phép sửa/Ghi chú/Hiệu lực/audit/Thứ tự,
    // ItemId/ParentId ẩn cột đặt sau Mã trong form.
    expect(itemNames).toEqual([
      'Name', 'Code', 'ItemId', 'ParentId', 'AllowEdit', 'Description', 'zt',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px',
    ]);
    const tcm = page('du-lieu-co-ban/chung-hau-dong-y');
    expect(tcm).toContain(field);
    expect(count(tcm, "name: 'AllowEdit'")).toBe(1);
    // dot-2502 (review 68): px form hideInTable trước zt + px
    // cột hideInForm cuối lưới đúng Index/Form gốc (dot-2495).
    expect(names(tcm)).toEqual([
      'zhmc', 'zhCode', 'py', 'wb', 'AllowEdit', 'px', 'zt',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px',
    ]);
  });

  it('knownFlagCellLabel AllowEdit: bool san Co/Khong, TCM suy OrganizeId, la fallback', () => {
    expect(knownFlagCellLabel('AllowEdit', true, {})).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', false, {})).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', 1, {})).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', '0', {})).toBe('Không');
    // TCM: khong co prop AllowEdit, suy tu OrganizeId nhu formatter goc
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: 'org1' })).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: '*' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: '' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', null, { OrganizeId: null })).toBe('Không');
    // bool san thang OrganizeId (Organize/ItemsData backend tinh san)
    expect(knownFlagCellLabel('AllowEdit', true, { OrganizeId: '*' })).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', undefined, {})).toBeUndefined();
    expect(knownFlagCellLabel('AllowEdit', 'x', { OrganizeId: 'org1' })).toBeUndefined();
    expect(knownFlagCellLabel('AllowEdit', undefined)).toBeUndefined();
    expect(knownFlagCellLabel('zt', true, {})).toBeUndefined();
  });

  it('backend/BFF san: VO bool + API tinh AllowEdit + TCM select * co OrganizeId', () => {
    const orgVo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysOrganizeVO.cs',
    );
    expect(orgVo).toContain('public bool AllowEdit { get; set; }');
    const itemsVo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysItemsDetailVO.cs',
    );
    expect(itemsVo).toContain('public bool AllowEdit { get; set; }');
    const sys = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs');
    expect(sys).toContain('item.AllowEdit = item.Id != topOrgId;');
    const sys2 = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs');
    expect(sys2).toContain('item.AllowEdit = item.OrganizeId != "*";');
    const tcmRepo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysTCMSyndromeRepo.cs',
    );
    expect(tcmRepo).toContain("select * from xt_zyzh(nolock) where (OrganizeId = '*')");
    expect(tcmRepo).toContain(
      "select * from xt_zyzh(nolock) where (OrganizeId = '*' or OrganizeId = @orgId)",
    );
    const tcmEntity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysTCMSyndromeEntity.cs',
    );
    expect(tcmEntity).toContain('public string OrganizeId { get; set; }');
    expect(tcmEntity).not.toContain('AllowEdit');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'Organize_GetTreeGridJson': 'paged'");
    expect(bff).toContain("'ItemsData_GetGridJson': 'paged'");
    expect(bff).toContain("'SysTCMSyndrome_GetGridJson': 'paged'");
    const orgScope = read(join(appRoot, 'src/lib/base-bff.ts'));
    expect(orgScope).not.toContain("'ItemsData_GetGridJson',");
  });
});
