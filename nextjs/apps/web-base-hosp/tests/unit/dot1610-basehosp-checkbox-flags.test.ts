// dot-1610: BaseHosp residual chac chan — 6 field checkbox string
// goc HOSP.Web bi thieu han trong form Next (xep chong dot-1601
// 6baf0c938; quet input type=checkbox toan Views):
// - ssbz/tsbz/sfbz: SysChargeItem/Form + CommonLibrary/
//   ChargeItemForm checkbox Co thuc hien (checked) / Co dac biet
//   (khong checked) / Co thu phi (checked); grid Index +
//   CommonLibrary/Index khong co cot -> hideInTable. Backend
//   SysChargeItem_SubmitForm ApplyFlag ca 3 (vang mat tao moi
//   mac dinh 0, trai checked goc ssbz/sfbz). Trang thuong
//   danh-muc-thu-phi/vat-tu/hang-muc-phi + tab sfxm cung entity.
// - zxks/zlks: Department/Form checkbox Khoa thuc hien / Khoa
//   chan tri (khong checked), grid khong cot; backend
//   Department_SubmitForm ApplyFlag zxks/zlks mac dinh 0.
// - mxb: SysDiagnosis/Form checkbox Benh man tinh (checked),
//   grid khong cot; backend SysDiagnosis_SubmitForm ApplyFlag
//   mxb (vang mat tao moi 0, trai checked goc).
// Khong lam: yjbz Department (entity bool, checkbox Next gui
// 1/0 chua chac bind bool — can kiem chung/backend rieng),
// jcbz SysWardBed + LanguageType User (form goc comment-out
// @*...*@, khong phai field dang hoat dong).
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell/HO71
// (chi them field vao config, khong doi co che gate).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formFields, tableFields } from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));
const hospApi = (rel: string) =>
  read(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API', rel));

const SS =
  "{ name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }";
const TS =
  "{ name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', defaultValue: '0', hideInTable: true }";
const SF =
  "{ name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }";
const ZX =
  "{ name: 'zxks', label: 'Khoa thực hiện', type: 'checkbox', defaultValue: '0', hideInTable: true }";
const ZL =
  "{ name: 'zlks', label: 'Khoa chẩn trị', type: 'checkbox', defaultValue: '0', hideInTable: true }";
const MX =
  "{ name: 'mxb', label: 'Bệnh mạn tính', type: 'checkbox', defaultValue: '1', hideInTable: true }";

function srcCount(needle: string): number {
  let n = 0;
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) n += read(p).split(needle).length - 1;
    }
  };
  walk(join(appRoot, 'src'));
  return n;
}

describe('dot-1610 checkbox flags thieu ssbz/tsbz/sfbz/zxks/zlks/mxb BaseHosp', () => {
  it('goc: checkbox form + checked dung, grid khong cot', () => {
    for (const rel of ['Views/SysChargeItem/Form.cshtml', 'Views/CommonLibrary/ChargeItemForm.cshtml']) {
      const form = hospWeb(rel);
      expect(form).toContain('<input id="ssbz" name="ssbz" type="checkbox" checked="checked">');
      expect(form).toContain('<input id="tsbz" name="tsbz" type="checkbox">');
      expect(form).toContain('<input id="sfbz" name="sfbz" type="checkbox" checked="checked">');
      expect(form).toContain('Cờ thực hiện:');
      expect(form).toContain('Cờ đặc biệt:');
      expect(form).toContain('Cờ thu phí:');
    }
    const dept = hospWeb('Views/Department/Form.cshtml');
    expect(dept).toContain('<input id="zxks" name="zxks" type="checkbox">');
    expect(dept).toContain('<input id="zlks" name="zlks" type="checkbox">');
    expect(dept).toContain('Khoa thực hiện:');
    expect(dept).toContain('Khoa chẩn trị:');
    const diag = hospWeb('Views/SysDiagnosis/Form.cshtml');
    expect(diag).toContain('<input id="mxb" name="mxb" type="checkbox" checked="checked">');
    expect(diag).toContain('Bệnh mạn tính:');
    for (const rel of [
      'Views/SysChargeItem/Index.cshtml',
      'Views/CommonLibrary/Index.cshtml',
      'Views/Department/Index.cshtml',
      'Views/SysDiagnosis/Index.cshtml',
    ]) {
      const grid = hospWeb(rel);
      for (const name of ['ssbz', 'tsbz', 'sfbz', 'zxks', 'zlks', 'mxb']) {
        expect(grid).not.toContain(`name: '${name}'`);
        expect(grid).not.toContain(`name: "${name}"`);
      }
    }
  });

  it('backend: ApplyFlag 6 field string, entity string', () => {
    const settlement = hospApi('Controllers/BaseController.Settlement.cs');
    expect(settlement).toContain('ApplyFlag(entity, r, "ssbz", isEdit, "0");');
    expect(settlement).toContain('ApplyFlag(entity, r, "tsbz", isEdit, "0");');
    expect(settlement).toContain('ApplyFlag(entity, r, "sfbz", isEdit, "0");');
    const sys = hospApi('Controllers/BaseController.Sys.cs');
    expect(sys).toContain('ApplyFlag(entity, r, "zxks", isEdit, "0");');
    expect(sys).toContain('ApplyFlag(entity, r, "zlks", isEdit, "0");');
    expect(hospApi('Controllers/BaseController.Catalog.cs')).toContain(
      'ApplyFlag(entity, r, "mxb", keyValue.HasValue, "0");',
    );
    const infra = join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure');
    const chargeEntity = read(join(infra, 'Domain/Entity/Settlement/SysChargeItemEntity.cs'));
    for (const name of ['ssbz', 'tsbz', 'sfbz']) {
      expect(chargeEntity).toContain(`public string ${name} { get; set; }`);
    }
    // yjbz bool: ly do de residual, khong ep checkbox 1/0
    expect(read(join(infra, 'Domain/Entity/SystemManage/SysDepartmentEntity.cs'))).toContain(
      'public bool yjbz { get; set; }',
    );
  });

  it('trang/tab: field dung entity, hideInTable, mac dinh theo checked goc', () => {
    for (const rel of [
      'du-lieu-co-ban/danh-muc-thu-phi',
      'du-lieu-co-ban/vat-tu',
      'thanh-toan/hang-muc-phi',
    ]) {
      expect(page(rel)).toContain(SS);
      expect(page(rel)).toContain(TS);
      expect(page(rel)).toContain(SF);
    }
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain(SS);
    expect(tabs).toContain(TS);
    expect(tabs).toContain(SF);
    expect(page('to-chuc/khoa-phong')).toContain(ZX);
    expect(page('to-chuc/khoa-phong')).toContain(ZL);
    expect(page('du-lieu-co-ban/chan-doan')).toContain(MX);
    // exact-set trong src: ssbz/tsbz/sfbz x5 (3 trang + tab + validator common-library-submit dot-2457), zxks x7 (khoa-phong checkbox + 3 trang sfxm dot-1627 + tab sfxm dot-1705 + validator department-submit + validator common-library-submit dot-2476), zlks x2 (trang + validator department-submit), mxb x1
    expect(srcCount("name: 'ssbz'")).toBe(5);
    expect(srcCount("name: 'tsbz'")).toBe(5);
    expect(srcCount("name: 'sfbz'")).toBe(5);
    expect(srcCount("name: 'zxks'")).toBe(7);
    expect(srcCount("name: 'zlks'")).toBe(2);
    expect(srcCount("name: 'mxb'")).toBe(1);
    // tab sfxm: vao form/payload, khong vao cot
    const fields = commonLibraryTabConfigs.sfxm.fields;
    for (const name of ['ssbz', 'tsbz', 'sfbz']) {
      expect(formFields(fields).some((f) => f.name === name)).toBe(true);
      expect(tableFields(fields).some((f) => f.name === name)).toBe(false);
    }
    expect(fields.find((f) => f.name === 'ssbz')?.defaultValue).toBe('1');
    expect(fields.find((f) => f.name === 'tsbz')?.defaultValue).toBe('0');
    expect(fields.find((f) => f.name === 'sfbz')?.defaultValue).toBe('1');
  });

  it('checkbox co che san: checked 1/true, gui 1/0, them moi theo defaultValue', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("f.defaultValue ?? (f.name === 'zt' ? '1' : f.type === 'checkbox' ? '0' : '')");
    expect(client).toContain("=== '1' || form[f.name] === 'true'");
    expect(client).toContain("[f.name]: e.target.checked ? '1' : '0'");
  });

  it('yjbz lam o dot-1617 (x2: trang + validator department-submit), jcbz x1 validator sys-ward-bed-submit (trang giuong-benh bo o dot-2506 vi comment Razor goc), LanguageType khong lam + khong dung uploadYB/ReportUrl/role gate', () => {
    expect(srcCount("name: 'yjbz'")).toBe(2);
    expect(srcCount("name: 'jcbz'")).toBe(1);
    expect(page('thanh-toan/giuong-benh')).not.toContain("name: 'jcbz'");
    expect(srcCount("name: 'LanguageType'")).toBe(0);
    // jcbz/LanguageType o goc nam trong khoi comment @* ... *@
    expect(hospWeb('Views/SysWardBed/Form.cshtml')).toContain('@*<tr>');
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain('dot-1480: Thêm/Sửa bản ghi thư viện chung');
    expect(tabs).toContain("fixedParams: { libraryScope: 'common' }");
    expect(tabs).toContain('libraryScope: true');
  });
});
