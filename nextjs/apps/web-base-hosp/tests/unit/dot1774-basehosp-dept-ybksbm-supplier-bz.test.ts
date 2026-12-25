// dot-1774: BaseHosp residual ybksbm khoa/phong + Bz nha cung cap
// thuoc (xep chong dot-1766 ece28763b; verify dot-1766 PASS tinh/
// CONDITIONAL, exact yp65/sfxm43 dot-2536 dat, khong fix-forward code).
// Goc Department/Form: ybksbm "Ma khoa quoc gia" input text khong
// required sau Code truoc mzzybz + newtouchFloatingSelector
// /ItemsData/GetSelectJson code=Occupation, chon ghi data-id (bindSelect
// cu comment-out); Index luoi cot gjksmc "Ten khoa quoc gia" +
// ybksbm "Ma khoa quoc gia". FE truoc config Quan tri khoa/phong
// thieu han ybksbm (chi bang doc tren co key ybksbm) — khong xem/sua
// duoc trong CRUD, luu lai giu gia tri cu qua Ent merge old. Nay field
// text tu do khong required sau Code, suggestionsAction
// ItemsData_GetSelectJson optionsParams code=Occupation (datalist
// value=id/Code label=text/Name nhu floating selector goc, van go
// ngoai danh sach), hien ca form+luoi nhu goc; gjksmc cot-only giu
// nguyen.
// Goc MedicineSupplier/Form: Bz "Ghi chu" textarea khong required sau
// zt; Index luoi khong cot Bz. FE truoc config Quan tri NCC thieu han
// Bz. Nay field textarea khong required hideInTable sau zt truoc
// audit nhu thu tu form goc.
// Backend san, khong sua .cs: SysDepartmentEntity.ybksbm, list
// GetListByOrg select dept.* + gjksmc join dept.ybksbm=de.Code, API
// Department GetFormJson FindEntity + SubmitForm Ent merge old,
// ItemsData_GetSelectJson id=item.Code/text=item.Name theo code;
// SysMedicineSupplierEntity.Bz, repo list select * xt_ypgys, API
// GetFormJson FindEntity(KeyInt) + SubmitForm Ent merge old; BFF
// paged/row/ack/rows da san. Exact yp dot1321 65 + sfxm dot1477 36
// giu nguyen. Residual: Staff audit, zxks ScopeOrg. Khong Shell/HO71/
// uploadYB/ReportUrl/role-gate1480/SyncYbyp.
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

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-1774 BaseHosp ybksbm khoa/phong + Bz NCC thuoc', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
    const strip = (src: string) =>
      src
        .split('\n')
        .map((line) => line.split('//')[0])
        .join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    const pageNames = [...page('he-thong/thu-vien-chung').matchAll(/\{ name: '([^']+)'/g)].map(
      (m) => m[1],
    );
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(pageNames);
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc Department Form/Index: ybksbm text khong required + floating selector Occupation + cot luoi', () => {
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Department/Form.cshtml');
    expect(form).toContain('Mã khoa quốc gia:');
    expect(form).toContain(
      '<input type="text" id="ybksbm" name="ybksbm" class="form-control" />',
    );
    expect(form).not.toContain('id="ybksbm" name="ybksbm" class="form-control required"');
    // thu tu form goc: Code -> ybksbm -> mzzybz
    const order = ['id="Code"', 'id="ybksbm"', 'id="mzzybz"'];
    const idx = order.map((s) => form.indexOf(s));
    expect(idx.every((v, i) => i === 0 || v > idx[i - 1])).toBe(true);
    // floating selector goc (bindSelect cu comment-out, khong dung)
    expect(form).toContain("$('#ybksbm').newtouchFloatingSelector({");
    expect(form).toContain("url: '/ItemsData/GetSelectJson',");
    expect(form).toContain("return 'code=Occupation&keyword=' + $.trim($('#ybksbm').val());");
    expect(form).toContain("$('#ybksbm').val($thistr.attr('data-id'));");
    expect(form).toContain("{ label: 'Mã khoa quốc gia', name: 'id'");
    expect(form).toContain("{ label: 'Tên khoa quốc gia', name: 'text'");
    const index = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Department/Index.cshtml');
    expect(index).toContain('{ label: "Tên khoa quốc gia", width: 115, name: "gjksmc" }');
    expect(index).toContain('{ label: "Mã khoa quốc gia", width: 115, name: "ybksbm" }');
  });

  it('FE khoa-phong: ybksbm sau Code, datalist Occupation, khong required/hide, gjksmc cot-only giu', () => {
    const src = page('to-chuc/khoa-phong');
    expect(src).toContain(
      "{ name: 'ybksbm', label: 'Mã khoa quốc gia', suggestionsAction: 'ItemsData_GetSelectJson', optionsParams: { code: 'Occupation' } }",
    );
    expect(count(src, "name: 'ybksbm'")).toBe(1);
    expect(src).toContain("{ name: 'gjksmc', label: 'Khoa BHYT', hideInForm: true }");
    const allNames = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    // uploadYB la promptField rowAction cuoi config, khong phai field CRUD
    const names = allNames.slice(0, allNames.indexOf('uploadYB'));
    expect(names).toEqual([
      'Name', 'Code', 'ybksbm', 'py', 'ParentId', 'px', 'mzzybz',
      'OrganizeName', 'gjksmc', 'yjbz', 'zxks', 'zlks',
      'UploadYB', 'RevokeYB', 'zt', // dot-2559: cot trang thai BHYT cot-only
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
    ]);
    // client datalist: value=id label=text mac dinh nhu floating goc
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("liveOptionsFromRows(data, valueField || 'id', labelField || 'text')");
    expect(client).toContain('<option key={o.value} value={o.value} label={o.label} />');
  });

  it('goc MedicineSupplier Form/Index + FE: Bz textarea Ghi chu sau zt, luoi goc khong cot Bz', () => {
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/MedicineSupplier/Form.cshtml');
    expect(form).toContain('Ghi chú:');
    expect(form).toContain(
      '<textarea id="Bz" name="Bz" class="form-control" style="height: 60px;"></textarea>',
    );
    const order = ['id="zt"', 'id="Bz"'];
    const idx = order.map((s) => form.indexOf(s));
    expect(idx[1]).toBeGreaterThan(idx[0]);
    const index = hosp('Newtouch.HIS.Base.HOSP.Web/Views/MedicineSupplier/Index.cshtml');
    expect(index).not.toContain("name: 'Bz'");
    const src = page('du-lieu-co-ban/nha-cung-cap-thuoc');
    expect(src).toContain(
      "{ name: 'Bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }",
    );
    expect(count(src, "name: 'Bz'")).toBe(1);
    const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    // dot-2471 review 58: thứ tự/nhãn đúng Form/Index gốc, bỏ Lxr.
    expect(names).toEqual([
      'gysmc', 'gysCode', 'Dz', 'Lxdh', 'py', 'px', 'zt', 'Bz',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
    ]);
  });

  it('backend/BFF san: entity/list/form/submit ca 2 + ItemsData id=Code text=Name', () => {
    const deptEntity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysDepartmentEntity.cs',
    );
    expect(deptEntity).toContain('public string ybksbm { get; set; }');
    const organize = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysOrganizeDmnService.cs',
    );
    expect(organize).toContain('select de.Name gjksmc,org.Name OrganizeName,dept.*');
    expect(organize).toContain('dept.ybksbm=de.Code');
    const sysApi = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs');
    expect(sysApi).toContain('Svc<ISysDepartmentRepository>().FindEntity(Key(r))');
    expect(sysApi).toContain('var entity = Ent<SysDepartmentEntity>(r, old);');
    const sys2Api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs');
    expect(sys2Api).toContain('GetValidListByItemCode(code, Keyword(r), Org(r))');
    expect(sys2Api).toContain('list.Add(new { id = item.Code, text = item.Name });');
    const supEntity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineSupplierEntity.cs',
    );
    expect(supEntity).toContain('public string Bz { get; set; }');
    const supRepo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineSupplierRepo.cs',
    );
    expect(supRepo).toContain('select * from xt_ypgys');
    const pharmApi = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(pharmApi).toContain('Svc<ISysMedicineSupplierRepo>().FindEntity(KeyInt(r))');
    expect(pharmApi).toContain('var entity = Ent<SysMedicineSupplierEntity>(r, old);');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'Department_GetTreeGridJson': 'paged'");
    expect(bff).toContain("'Department_GetFormJson': 'row'");
    expect(bff).toContain("'Department_SubmitForm': 'ack'");
    expect(bff).toContain("'ItemsData_GetSelectJson': 'rows'");
    expect(bff).toContain("'MedicineSupplier_GetGridJson': 'paged'");
    expect(bff).toContain("'MedicineSupplier_GetFormJson': 'row'");
    expect(bff).toContain("'MedicineSupplier_SubmitForm': 'ack'");
  });
});
