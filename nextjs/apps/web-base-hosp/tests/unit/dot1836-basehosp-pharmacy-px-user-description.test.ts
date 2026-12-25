// dot-1836: BaseHosp residual px Khoa duoc + cot Description
// Nguoi dung (xep chong dot-1828 299db7673; dot-1828-verify chua
// co luc mo vong, khong fix-forward bat buoc trong report
// dot-1828, khong revert Description/px Organize dot-1828).
// Goc HOSP.Web Views/PharmacyDepartment/Index.cshtml luoi co cot
// hien { label: 'Thu tu', name: 'px' } sau audit; Form.cshtml px
// la input text nhan 'Thu tu' sau py truoc zt, khong required.
// FE truoc: trang khoa-duoc thieu han px, khong xem/sua duoc thu
// tu khoa duoc (luu sua giu gia tri cu nho Ent merge old). Nay
// them px number step 1 sau py truoc zt (thu tu form goc), khong
// required. Backend san, khong sua .cs: list select * xt_yfbm
// (GetPagintionList) -> SysPharmacyDepartmentEntity.px int?;
// GetFormJson FindEntity; SubmitForm Ent<...>(r, old) merge.
// Goc Views/User/Index.cshtml luoi co cot hien
// { label: 'Ghi chu nhan vien', name: 'Description' } sau Locked
// truoc zt; Form.cshtml khong input Description (ghi chu cua
// nhan vien lien ket, sua o Staff). FE truoc thieu han cot nay.
// Nay them Description hideInForm sau Locked (chi cot, khong
// form/payload). Backend san: SysUserDmnService.GetPagintionList
// SQL select c.[Description] (Sys_Staff) -> SysUserVO.Description,
// API User_GetGridJson Paged(Safe(rows)) Safe chi cat
// password/secretkey/accesskey. Exact yp dot1321 65 + sfxm
// dot1477 36 giu nguyen. Residual: gate org Module sua/xoa,
// Staff audit, zxks ScopeOrg. Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480/SyncYbyp/AuthToken.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));
const count = (src: string, needle: string) => src.split(needle).length - 1;
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1836 BaseHosp px Khoa duoc + Description Nguoi dung', () => {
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

  it('goc PharmacyDepartment cot px hien, form px text sau py truoc zt khong required', () => {
    const idx = hosp('Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/Index.cshtml');
    expect(idx).toContain("{ label: 'Thứ tự', name: 'px', width: 40, align: 'left' }");
    expect(idx.indexOf("name: 'LastModifyTime'")).toBeLessThan(idx.indexOf("name: 'px'"));
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/PharmacyDepartment/Form.cshtml');
    expect(form).toContain('Thứ tự:');
    expect(form).toContain(
      '<input id="px" name="px" type="text" class="form-control" placeholder="" />',
    );
    expect(form.indexOf('id="py"')).toBeLessThan(form.indexOf('id="px"'));
    expect(form.indexOf('id="px"')).toBeLessThan(form.indexOf('id="zt"'));
  });

  it('FE khoa-duoc px number sau py truoc zt/audit, dung 1 lan, khong required', () => {
    const fe = page('du-lieu-co-ban/khoa-duoc');
    // dot-2503 supersede: px form hideInTable trước zt + cột px
    // hideInForm cuối lưới sau audit đúng Index/Form gốc.
    expect(fe).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true }");
    expect(fe).toContain("{ name: 'px', label: 'Thứ tự', hideInForm: true }");
    expect(count(fe, "name: 'px'")).toBe(2);
    expect(fe.lastIndexOf("name: 'py'")).toBeLessThan(fe.indexOf("name: 'px'"));
    expect(fe.indexOf("name: 'px'")).toBeLessThan(fe.indexOf("name: 'zt'"));
    expect(fe.lastIndexOf("name: 'px'")).toBeGreaterThan(fe.indexOf("name: 'LastModifyTime'"));
    // Description/px Organize dot-1828 khong revert
    const org = page('to-chuc');
    expect(org).toContain("{ name: 'Description', label: 'Giới thiệu', type: 'textarea' }");
    expect(org).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }");
  });

  it('goc User cot Description sau Locked truoc zt, form khong input; FE hideInForm sau Locked', () => {
    const idx = hosp('Newtouch.HIS.Base.HOSP.Web/Views/User/Index.cshtml');
    expect(idx).toContain(
      "{ label: 'Ghi chú nhân viên', name: 'Description', width: 200, align: 'left' }",
    );
    expect(idx.indexOf('name: "Locked"')).toBeLessThan(idx.indexOf("name: 'Description'"));
    expect(idx.indexOf("name: 'Description'")).toBeLessThan(idx.indexOf('name: "zt"'));
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/User/Form.cshtml');
    expect(form).not.toContain('name="Description"');
    const fe = page('to-chuc/nguoi-dung');
    expect(fe).toContain(
      "{ name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }",
    );
    expect(count(fe, "name: 'Description'")).toBe(1);
    expect(fe.indexOf("name: 'Locked'")).toBeLessThan(fe.indexOf("name: 'Description'"));
    expect(fe.indexOf("name: 'Description'")).toBeLessThan(fe.indexOf("name: 'zt'"));
  });

  it('backend ca 2 san: select */c.[Description] + entity/VO + FindEntity/Ent merge/Safe, BFF san', () => {
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysPharmacyDepartmentEntity.cs',
    );
    expect(entity).toContain('public int? px { get; set; }');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysPharmacyDepartmentRepo.cs',
    );
    expect(repo).toContain('select * from xt_yfbm');
    const apiPharmacy = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(apiPharmacy).toContain('.GetPagintionList(pagination, Org(r), Keyword(r))');
    expect(apiPharmacy).toContain('Svc<ISysPharmacyDepartmentRepo>().FindEntity(KeyInt(r))');
    expect(apiPharmacy).toContain('Ent<SysPharmacyDepartmentEntity>(r, old)');
    const vo = hosp('Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysUserVO.cs');
    expect(vo).toContain('public string Description { get; set; }');
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysUserDmnService.cs',
    );
    expect(dmn).toContain('c.[Description]');
    const apiUser = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs');
    expect(apiUser).toContain('return Paged(Safe(rows), pagination);');
    const apiBase = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs');
    expect(apiBase).toContain('p.Name.IndexOf("password", StringComparison.OrdinalIgnoreCase)');
    expect(apiBase).toContain('string.Equals(p.Name, "accesskey", StringComparison.OrdinalIgnoreCase)');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'PharmacyDepartment_GetGridJson': 'paged'");
    expect(bff).toContain("'PharmacyDepartment_GetFormJson': 'row'");
    expect(bff).toContain("'PharmacyDepartment_SubmitForm': 'ack'");
    expect(bff).toContain("'User_GetGridJson': 'paged'");
  });
});
