// dot-1617: BaseHosp residual dot-1610 — yjbz/jcbz/LanguageType
// ra lai theo goc, chi lam khi chung minh chac chan entity/backend:
// - yjbz (Department/Form "Co ky thuat y te", checkbox khong checked,
//   KHONG comment-out; grid Department/Index khong cot -> hideInTable,
//   defaultValue 0): entity SysDepartmentEntity.yjbz la bool.
//   Checkbox Next gui "1"/"0" khi toggle, preload GetFormJson bool
//   true/false -> String(v) "true"/"false" (checked khi "1"/"true").
//   Backend truoc day chua chac: Ent Newtonsoft ToObject chua chac
//   bind chuoi "1" sang bool, SetProp Convert.ChangeType("1",bool)
//   throw bi catch nuot. Fix chac chan 2 lop: NormalizeBoolFlag
//   chuan hoa token entity thanh boolean JSON TRUOC Ent (vang mat
//   giu nguyen: sua overlay cu, tao moi false; rong/null bo property
//   cung semantics vang mat) + SetProp parse bool "1"/"true"/"on"
//   de ApplyFlag(entity,"yjbz",isEdit,"0") ghi dung bool.
// - jcbz (SysWardBed/Form) + LanguageType (User/Form): nam trong
//   khoi comment-out @*...*@ o goc, khong phai field dang hoat dong
//   -> KHONG them (them la lech goc), du backend da co ApplyFlag
//   jcbz / xu ly LanguageType token khi client gui.
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell/HO71.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));
const hospApi = (rel: string) =>
  read(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API', rel));

const YJ =
  "{ name: 'yjbz', label: 'Cờ kỹ thuật y tế', type: 'checkbox', defaultValue: '0', hideInTable: true }";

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

describe('dot-1617 yjbz bool BaseHosp, jcbz/LanguageType comment-out khong lam', () => {
  it('goc: yjbz checkbox hoat dong khong checked, grid khong cot; jcbz/LanguageType comment-out', () => {
    const dept = hospWeb('Views/Department/Form.cshtml');
    expect(dept).toContain('Cờ kỹ thuật y tế:');
    expect(dept).toContain('<input id="yjbz" name="yjbz" type="checkbox">');
    // yjbz dung truoc zxks/zlks nhu thu tu form goc, khong trong @* *@
    expect(dept.indexOf('name="yjbz"')).toBeLessThan(dept.indexOf('name="zxks"'));
    expect(dept).not.toContain('@*');
    const grid = hospWeb('Views/Department/Index.cshtml');
    expect(grid).not.toContain('name: "yjbz"');
    expect(grid).not.toContain("name: 'yjbz'");
    // jcbz: trong khoi @*<tr> ... </tr>*@ cua SysWardBed/Form
    const bed = hospWeb('Views/SysWardBed/Form.cshtml');
    const bedComment = bed.slice(bed.indexOf('@*<tr>'), bed.indexOf('</tr>*@'));
    expect(bedComment).toContain('<input id="jcbz" name="jcbz" type="checkbox" checked="checked">');
    // LanguageType: trong khoi @*<tr> ... </tr>*@ cua User/Form
    const user = hospWeb('Views/User/Form.cshtml');
    const userComment = user.slice(user.indexOf('@*<tr>'), user.indexOf('</tr>*@'));
    expect(userComment).toContain('<input id="LanguageType" name="LanguageType" type="checkbox">');
  });

  it('entity bool + backend 2 lop chac chan truoc/sau Ent', () => {
    const infra = join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure');
    expect(read(join(infra, 'Domain/Entity/SystemManage/SysDepartmentEntity.cs'))).toContain(
      'public bool yjbz { get; set; }',
    );
    const sys = hospApi('Controllers/BaseController.Sys.cs');
    // Normalize TRUOC Ent, ApplyFlag sau Ent, mac dinh tao moi "0"
    expect(sys.indexOf('NormalizeBoolFlag(r, "yjbz");')).toBeGreaterThan(-1);
    expect(sys.indexOf('NormalizeBoolFlag(r, "yjbz");')).toBeLessThan(
      sys.indexOf('var entity = Ent<SysDepartmentEntity>(r, old);'),
    );
    expect(sys).toContain('ApplyFlag(entity, r, "yjbz", isEdit, "0");');
    const base = hospApi('Controllers/BaseController.cs');
    // NormalizeBoolFlag: token -> JValue bool, rong/null bo property
    expect(base).toContain('protected static void NormalizeBoolFlag(BaseRequest req, string field)');
    expect(base).toContain('prop.Value = new JValue(on);');
    expect(base).toContain('prop.Remove();');
    // SetProp: bool parse "1"/"true"/"on" thay Convert.ChangeType throw
    expect(base).toContain('if (target == typeof(bool) && value is string flag)');
    expect(base).toContain('prop.SetValue(entity, on);');
  });

  it('trang khoa-phong: yjbz x1 truoc zxks, jcbz/LanguageType x0, excluded nguyen', () => {
    const khoa = page('to-chuc/khoa-phong');
    expect(khoa).toContain(YJ);
    expect(khoa.indexOf(YJ)).toBeLessThan(khoa.indexOf("name: 'zxks'"));
    // dot-2559: 1 field trang khoa-phong + 1 khai validator
    // lib/department-submit.ts.
    expect(srcCount("name: 'yjbz'")).toBe(2);
    // dot-2559: jcbz chi khai validator lib/sys-ward-bed-submit.ts.
    expect(srcCount("name: 'jcbz'")).toBe(1);
    expect(srcCount("name: 'LanguageType'")).toBe(0);
    expect(khoa).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain('dot-1480: Thêm/Sửa bản ghi thư viện chung');
  });

  it('co che checkbox san: preload bool true/false, toggle gui 1/0, them moi default 0', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("f.defaultValue ?? (f.name === 'zt' ? '1' : f.type === 'checkbox' ? '0' : '')");
    expect(client).toContain("=== '1' || form[f.name] === 'true'");
    expect(client).toContain("[f.name]: e.target.checked ? '1' : '0'");
    // preload: String(v) bien bool true/false thanh "true"/"false"
    expect(client).toContain(': String(v);');
  });
});
