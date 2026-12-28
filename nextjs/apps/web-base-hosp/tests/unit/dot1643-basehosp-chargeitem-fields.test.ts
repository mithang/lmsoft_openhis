// dot-1643: BaseHosp residual SysChargeItem form fields con thieu han
// so goc HOSP.Web SysChargeItem/Form + CommonLibrary/ChargeItemForm
// (hai form trung field, chi khac OrganizeId comment-out o ban chung):
// - zfxz select bat buoc EnumZFXZv2 (1 Tu tra/4 Loai A/5 Loai B/6 Loai C,
//   nhu thuoc) + cot luoi formatter goc (ma legacy 0/2/3 ngoai options
//   fallback ma qua knownSelectCellLabel nhu dot-1566).
// - Cot luoi goc hien: gg Quy cach, ybdm Ma BHYT, gjybdm Ma BHYT quoc
//   gia, gjybmc Ten BHYT quoc gia, sccj Nha san xuat, cxjje So tien
//   vuot gia tran, px Thu tu (tab sfxm da co cac cot nay tu dot-1477,
//   3 trang hang muc phi chua co).
// - Form-only (luoi goc khong cot -> hideInTable): pzwh So dang ky,
//   wjdm Ma gia, duration Thoi luong (phut), bz Ghi chu textarea,
//   zfbl Ty le tu tra + dwjls So luong don vi tinh default 1 (gia tri
//   value="1" form goc; trang thanh-toan/hang-muc-phi da co 2 field
//   nay hien cot tu truoc, giu nguyen).
// - xnhybdm form goc comment-out (@* *@) + cot luoi hidden, nbdlCode
//   display:none: khong them nhu dot-1627.
// Backend khong can sua: SysChargeItemVO : SysChargeItemEntity, luoi
// select a.*, GetForm tra entity, SubmitForm Ent merge old nen field
// moi doc/ghi dung ca ban thuong lan ban Base (thu vien chung "*").
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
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

const PAGES = [
  'thanh-toan/hang-muc-phi',
  'du-lieu-co-ban/danh-muc-thu-phi',
  'du-lieu-co-ban/vat-tu',
] as const;

const ZFXZ =
  "{ name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }";
const VISIBLE = [
  "{ name: 'gg', label: 'Quy cách' }",
  "{ name: 'sccj', label: 'Nhà sản xuất' }",
  "{ name: 'gjybdm', label: 'Mã BHYT quốc gia' }",
  "{ name: 'ybdm', label: 'Mã BHYT' }",
  "{ name: 'gjybmc', label: 'Tên BHYT quốc gia' }",
  "{ name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any' }",
  "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }",
];
const FORM_ONLY = [
  "{ name: 'pzwh', label: 'Số đăng ký', hideInTable: true }",
  "{ name: 'wjdm', label: 'Mã giá', hideInTable: true }",
  "{ name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true }",
  "{ name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }",
];
const ZFBL_DWJLS = [
  "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', hideInTable: true }",
  "{ name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true }",
];

describe('dot-1643 SysChargeItem form fields BaseHosp', () => {
  it('goc: form + luoi + comment-out/display-none', () => {
    for (const rel of ['Views/SysChargeItem/Form.cshtml', 'Views/CommonLibrary/ChargeItemForm.cshtml']) {
      const form = hospWeb(rel);
      expect(form).toContain('@Html.DropDownList("zfxz", Newtouch.Infrastructure.EnumZFXZv2.ZF.ToDescSelectList()');
      for (const name of ['pzwh', 'gg', 'sccj', 'gjybdm', 'ybdm', 'cxjje', 'gjybmc', 'wjdm', 'duration', 'px', 'bz', 'zfbl']) {
        expect(form).toContain(`name="${name}"`);
      }
      expect(form).toContain('<input id="dwjls" name="dwjls" type="text" class="form-control" value="1"');
      // xnhybdm comment-out, nbdlCode display:none -> khong them
      expect(form).toContain('@*<td class="formTitle">Mã BHYT nông thôn mới: </td>');
      expect(form).toContain('style="display:none">Nhóm thu phí lớn bảo hiểm nông nghiệp:</td>');
    }
    const grid = hospWeb('Views/SysChargeItem/Index.cshtml');
    // dot-1994: dich label doi mot so cot sang nhay kep (name: "ybdm").
    for (const col of ['gg', 'ybdm', 'gjybdm', 'gjybmc', 'sccj', 'zfxz', 'cxjje', 'px']) {
      expect(grid).toMatch(new RegExp(`name: ['"]${col}['"]`));
    }
    for (const col of ['pzwh', 'wjdm', 'duration', 'bz', 'zfbl', 'dwjls']) {
      expect(grid).not.toMatch(new RegExp(`name: ['"]${col}['"]`));
    }
    // enum goc 1/4/5/6
    const enumDb = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs'),
    );
    expect(enumDb).toContain('public enum EnumZFXZv2');
    expect(enumDb).toContain('ZF = 1,');
    expect(enumDb).toContain('J = 4,');
    expect(enumDb).toContain('Y = 5,');
    expect(enumDb).toContain('B = 6,');
  });

  it('FE 3 trang: zfxz + cot luoi + form-only, khong xnhybdm/nbdlCode', () => {
    for (const rel of PAGES) {
      const src = page(rel);
      expect(src).toContain(ZFXZ);
      for (const f of [...VISIBLE, ...FORM_ONLY]) expect(src).toContain(f);
      expect(src).not.toContain("name: 'xnhybdm'");
      expect(src).not.toContain("name: 'nbdlCode'");
      // moi field dung 1 lan trong trang
      for (const name of ['zfxz', 'gg', 'pzwh', 'sccj', 'gjybdm', 'ybdm', 'gjybmc', 'cxjje', 'wjdm', 'duration', 'px', 'bz', 'zfbl', 'dwjls']) {
        expect(src.split(`name: '${name}'`).length - 1).toBe(1);
      }
    }
    // zfbl/dwjls: danh-muc/vat-tu them hideInTable + default 1;
    // thanh-toan da co tu truoc (hien cot) giu nguyen
    for (const rel of ['du-lieu-co-ban/danh-muc-thu-phi', 'du-lieu-co-ban/vat-tu']) {
      for (const f of ZFBL_DWJLS) expect(page(rel)).toContain(f);
    }
    expect(page('thanh-toan/hang-muc-phi')).toContain(
      "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any' }",
    );
  });

  it('FE tab sfxm thu vien chung: cung field, cot cu giu nguyen', () => {
    const fields = commonLibraryTabConfigs.sfxm.fields;
    const byName = new Map(fields.map((f) => [f.name, f]));
    expect(byName.get('zfxz')).toMatchObject({ label: 'Tính chất tự trả', type: 'select', required: true });
    expect(byName.get('zfxz')?.options?.map((o) => o.value)).toEqual(['', '1', '4', '5', '6']);
    expect(byName.get('zfxz')?.hideInTable).toBeUndefined();
    for (const name of ['pzwh', 'wjdm', 'duration', 'bz', 'zfbl', 'dwjls']) {
      expect(byName.get(name)?.hideInTable).toBe(true);
    }
    expect(byName.get('dwjls')?.defaultValue).toBe('1');
    expect(byName.get('bz')?.type).toBe('textarea');
    // dot-2536 review79: cot luoi gridList4 giu nguyen qua ban
    // cot-only, form ChargeItemForm qua ban form-only (nhan
    // cxjje/ybdm khac nhau giua cot va form goc).
    const tableByName = new Map(tableFields(fields).map((f) => [f.name, f]));
    const formByName = new Map(formFields(fields).map((f) => [f.name, f]));
    for (const name of ['gg', 'ybdm', 'gjybdm', 'gjybmc', 'sccj', 'cxjje', 'px']) {
      expect(tableByName.get(name)?.hideInTable).toBeUndefined();
      expect(formByName.get(name)?.hideInForm).toBeUndefined();
    }
    expect(tableByName.get('cxjje')?.label).toBe('Số tiền vượt giá trần');
    expect(formByName.get('cxjje')?.label).toBe('Giá trần BHYT');
    expect(tableByName.get('ybdm')?.label).toBe('Mã BHYT');
    expect(formByName.get('ybdm')?.label).toBe('Mã BHYT tỉnh');
    expect(byName.has('xnhybdm')).toBe(false);
    expect(byName.has('nbdlCode')).toBe(false);
    expect(byName.get('zxks')).toMatchObject({ label: 'Khoa thực hiện mặc định', type: 'select', hideInTable: true }); // dot-1705 residual dot-1627 da lam
  });

  it('backend san: VO ke thua entity + luoi a.* + Ent merge', () => {
    const vo = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysChargeItemVO.cs'),
    );
    expect(vo).toContain('public class SysChargeItemVO : SysChargeItemEntity');
    const dmn = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/Settlement/SysChargeItemDmnService.cs'),
    );
    expect(dmn).toContain('select a.*, b.dlmc sfdlmc');
    const entity = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeItemEntity.cs'),
    );
    for (const prop of ['zfxz', 'pzwh', 'gg', 'sccj', 'gjybdm', 'ybdm', 'cxjje', 'gjybmc', 'wjdm', 'duration', 'px', 'bz', 'zfbl', 'dwjls']) {
      expect(entity).toContain(` ${prop} { get; set; }`);
    }
  });

  it('excluded giu nguyen: uploadYB/ReportUrl', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    // khong field UI xnhybdm trong src; dot-2476 review60 chi
    // validator common-library-submit x2 (A035 + A042/A043)
    let n = 0;
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) n += read(p).split("name: 'xnhybdm'").length - 1;
      }
    };
    walk(join(appRoot, 'src'));
    expect(n).toBe(2);
  });
});
