// dot-1647: BaseHosp residual SysMedicine field text/number thieu han
// so goc HOSP.Web SysMedicine/SysMedicineAdd + CommonLibrary/
// SysCommonMedicineAdd + SysCommonStuffAdd (3 form trung field, chi
// khac: kcyjz chi form thuong; zbbz/yptssx/tsypbz/ypfl* vang o Stuff):
// - Form-only (luoi goc khong cot hoac hidden -> hideInTable): spm Ten
//   thuong mai (cot hidden), pzwh So dang ky, mrjl Lieu dung mac dinh,
//   ybgg Quy cach BHYT, bz Ghi chu textarea, pfj Gia ban buon, zxdw
//   Don vi nho nhat, bzs He so kho thuoc, dcxl/mbxl Gioi han.
// - Cot luoi goc hien + form co input: gjybdm/gjybmc/ybdm Ma BHYT,
//   zfbl Ty le tu tra, zycls/mzcls So luong le noi/ngoai tru, ycmc
//   Ten nha san xuat (tab yp/hc da co, 2 trang thuoc chua co).
// - Cot luoi goc hien, form khong input -> hideInForm (khong payload,
//   Ent merge old giu): djdw Don vi dinh gia, ypbzdm Ma dong goi,
//   mzzybz formatter 0 Chung/1 Ngoai tru/2 Noi tru (backend ghi cung
//   "1", ma khac fallback ma qua knownSelectCellLabel), cxjje Gia
//   tran BHYT (form ybdj khong co trong SysMedicineVO -> field chet,
//   khong them). ypzsm So chuan thuoc quoc gia chi luoi CommonLibrary
//   + list Common select -> chi tab yp/hc hideInForm.
// - kcyjz Gia tri canh bao ton kho chi 2 trang thuoc thuong: form
//   SysCommon* khong co, GetFormJson Base khong select (preload
//   trong se ghi null de khi sua ban Base) -> khong them o tab chung.
// - xnhybdm display:none ca 3 form + cot hidden: khong them.
// Backend khong sua: SysMedicineVO co du prop, GetPaginationList/
// GetFormJson (thuong + Base) select du field moi, SubmitMedicine
// UpdateEnity(Base)Properties ghi du field form (tru kcyjz ban Base).
// Residual: mrpc GetPcSelectJson/mryf floating usage/ypflCode/jx
// catalog (FK), isKss/kssId + tab khang sinh, px tab chung (list
// Common khong select px).
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) =>
  read(join(repoRoot, 'Newtouch.HIS.Base', rel));

const COMMON = [
  "{ name: 'spm', label: 'Tên thương mại', hideInTable: true }",
  "{ name: 'pzwh', label: 'Số đăng ký', hideInTable: true }",
  "{ name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true }",
  "{ name: 'gjybdm', label: 'Mã BHYT quốc gia' }",
  "{ name: 'gjybmc', label: 'Tên BHYT quốc gia' }",
  "{ name: 'ybdm', label: 'Mã BHYT' }",
  "{ name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true }",
  "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any' }",
  "{ name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }",
  "{ name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', hideInTable: true }",
  "{ name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true, suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc' }", // dot-1714 combobox don vi
  "{ name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true }",
  "{ name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true }",
  "{ name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', hideInTable: true, required: true }",
  "{ name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', hideInTable: true }",
  "{ name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', hideInTable: true }",
  "{ name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }",
  "{ name: 'ypbzdm', label: 'Mã đóng gói thuốc', hideInForm: true }",
  "{ name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', hideInForm: true, options: [{ value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }",
  "{ name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', hideInForm: true }",
];
const FORM_NAMES = [
  'spm', 'pzwh', 'mrjl', 'gjybdm', 'gjybmc', 'ybdm', 'ybgg', 'zfbl',
  'bz', 'pfj', 'zxdw', 'zycls', 'mzcls', 'bzs', 'dcxl', 'mbxl', 'ycmc',
];

describe('dot-1647 SysMedicine fields BaseHosp', () => {
  it('goc: 3 form + luoi + display-none/field chet', () => {
    const forms = [
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonStuffAdd.cshtml',
    ].map(hosp);
    for (const form of forms) {
      for (const name of FORM_NAMES) expect(form).toContain(`name="${name}"`);
      // cot-only khong co input form; xnhybdm display:none
      for (const name of ['djdw', 'ypbzdm', 'mzzybz', 'cxjje', 'ypzsm']) {
        expect(form).not.toContain(`name="${name}"`);
      }
      expect(form).toContain('style="display:none"');
      expect(form).toContain('name="xnhybdm"');
      expect(form).toContain('name="ybdj"'); // field chet, VO khong co
    }
    // kcyjz chi form thuong
    expect(forms[0]).toContain('name="kcyjz"');
    expect(forms[1]).not.toContain('name="kcyjz"');
    expect(forms[2]).not.toContain('name="kcyjz"');
    const grid = hosp('Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/Index.cshtml');
    // dot-1994: dich label doi mot so cot sang nhay kep (name: "ybdm").
    for (const col of ['ybdm', 'gjybmc', 'gjybdm', 'zfxz', 'mzcls', 'zycls', 'djdw', 'zfbl', 'ycmc', 'ypbzdm', 'mzzybz', 'cxjje']) {
      expect(grid).toMatch(new RegExp(`name: ['"]${col}['"]`));
    }
    expect(grid).toContain("name: 'spm', width: 100, align: 'left', hidden: true");
    for (const col of ['pzwh', 'mrjl', 'ybgg', 'bz', 'pfj', 'zxdw', 'bzs', 'dcxl', 'mbxl', 'kcyjz', 'ypzsm']) {
      expect(grid).not.toMatch(new RegExp(`name: ['"]${col}['"]`));
    }
    const commonGrid = hosp('Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/Index.cshtml');
    expect(commonGrid).toContain("name: 'ypzsm'");
  });

  it('FE 2 trang thuoc: COMMON + ycmc/kcyjz, khong ypzsm/xnhybdm/ybdj', () => {
    // dot-2576: 2 trang thuoc placeholder nguyen van SysMedicineAdd
    // (zycls/mzcls/bzs co placeholder, con lai rong); COMMON goc giu
    // cho tab thu-vien-chung (ho CommonLibrary, ngoai slice).
    const PH: Record<string, string> = {
      zycls: 'Hệ số chuyển đổi nội trú',
      mzcls: 'Hệ số chuyển đổi ngoại trú',
      bzs: 'Hệ số chuyển đổi kho thuốc',
    };
    const withPh = (f: string) =>
      f.includes('hideInForm')
        ? f
        : f.replace(
        /^(\{ name: '([^']+)', label: '[^']+')/,
        (_m, head: string, name: string) =>
          `${head}, placeholder: '${PH[name] ?? ''}'`,
      );
    for (const rel of ['du-lieu-co-ban/thuoc', 'du-lieu-co-ban/danh-muc-thuoc']) {
      const src = page(rel);
      for (const f of COMMON) expect(src).toContain(withPh(f));
      expect(src).toContain(
        "{ name: 'ycmc', label: 'Tên nhà sản xuất', placeholder: '' }",
      );
      expect(src).toContain(
        "{ name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', placeholder: 'Đặt giá trị theo đơn vị nhỏ nhất', type: 'number', step: '1', hideInTable: true }",
      );
      for (const name of ['ypzsm', 'xnhybdm', 'ybdj']) {
        expect(src).not.toContain(`name: '${name}'`);
      }
      for (const name of [...FORM_NAMES, 'kcyjz', 'djdw', 'ypbzdm', 'mzzybz', 'cxjje']) {
        expect(src.split(`name: '${name}'`).length - 1).toBe(1);
      }
    }
  });

  it('FE tab yp inline + hc: COMMON + ypzsm, khong kcyjz/xnhybdm/ybdj', () => {
    const src = page('he-thong/thu-vien-chung');
    // dot-2581 A370: cot gridList1 cot-only dung chung lib, field
    // form gjybdm/gjybmc/ybdm/zfbl/zycls/mzcls an cot; COMMON con
    // lai giu nguyen, 4 cot-only cu + ypzsm nam trong lib.
    const moved = ['gjybdm', 'gjybmc', 'ybdm', 'zfbl', 'zycls', 'mzcls', 'djdw', 'ypbzdm', 'mzzybz', 'cxjje'];
    for (const f of COMMON.filter((x) => !moved.some((n) => x.includes(`name: '${n}'`)))) {
      expect(src).toContain(f);
    }
    for (const n of ['gjybdm', 'gjybmc', 'ybdm', 'zfbl', 'zycls', 'mzcls']) {
      expect(src).toMatch(new RegExp(`\\{ name: '${n}', label: '[^']+'[^}]*hideInTable: true`));
    }
    expect(src).toContain('...commonLibraryMedicineGridColumns');
    const lib = read(join(appRoot, 'src/lib/common-library-grid-columns.ts'));
    expect(lib).toContain("{ name: 'ypzsm', label: 'Số chuẩn thuốc quốc gia', hideInForm: true }");
    expect(lib).toContain("{ name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }");
    for (const name of ['kcyjz', 'xnhybdm', 'ybdj']) {
      expect(src).not.toContain(`name: '${name}'`);
    }
    const hc = commonLibraryTabConfigs.hc.fields;
    const byName = new Map(hc.map((f) => [f.name, f]));
    for (const name of ['spm', 'pzwh', 'mrjl', 'ybgg', 'bz', 'pfj', 'zxdw', 'bzs', 'dcxl', 'mbxl']) {
      expect(byName.get(name)?.hideInTable).toBe(true);
      expect(byName.get(name)?.hideInForm).toBeUndefined();
    }
    // dot-2581: byName last-wins = field form an cot; cot hien la
    // cot-only cung ten o dau fields (khoa o test dot2581).
    for (const name of ['gjybdm', 'gjybmc', 'ybdm', 'zfbl', 'zycls', 'mzcls']) {
      expect(byName.get(name)?.hideInTable).toBe(true);
      expect(byName.get(name)?.hideInForm).toBeUndefined();
    }
    for (const name of ['djdw', 'ypbzdm', 'mzzybz', 'cxjje', 'ypzsm']) {
      expect(byName.get(name)?.hideInForm).toBe(true);
      expect(byName.get(name)?.hideInTable).toBeUndefined();
      expect(byName.get(name)?.required).toBeUndefined();
    }
    expect(byName.get('mzzybz')?.options?.map((o) => o.value)).toEqual(['0', '1', '2']);
    expect(byName.get('bz')?.type).toBe('textarea');
    for (const name of ['kcyjz', 'xnhybdm', 'ybdj']) expect(byName.has(name)).toBe(false);
    // dot-2581: ycmc 2 lan co chu dich (cot-only Ten nha san xuat
    // gridList3 + form Nha san xuat an cot).
    expect(hc.filter((f) => f.name === 'ycmc')).toHaveLength(2);
  });

  it('backend san: VO + list/form select + Update ghi, ybdj vang VO', () => {
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs',
    );
    for (const prop of [...FORM_NAMES, 'kcyjz', 'djdw', 'ypbzdm', 'mzzybz', 'ypzsm']) {
      expect(vo).toContain(` ${prop} { get; set; }`);
    }
    expect(vo).toContain('decimal ?cxjje { get; set; }');
    expect(vo).not.toContain(' ybdj { get; set; }');
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const common = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/CommonLibrayDmnService.cs',
    );
    // form preload ca 2 ban select field form (kcyjz chi ban thuong)
    for (const name of FORM_NAMES) {
      expect(dmn).toContain(name);
      expect(common).toContain(name);
    }
    expect(dmn).toContain('kcyjz');
    expect(common).not.toContain('kcyjz');
    expect(common).toContain('d.ypzsm');
    // ghi: UpdateEnityProperties + ban Base cung gan field form
    for (const name of FORM_NAMES) {
      expect(dmn.split(`= model.${name};`).length - 1).toBeGreaterThanOrEqual(2);
    }
    // kcyjz: ban thuong + overload sua ban Base, vang o
    // UpdateEnityBaseProperties (tao moi "*") -> 2 lan gan.
    expect(dmn.split('= model.kcyjz;').length - 1).toBe(2);
  });

  it('excluded giu nguyen: uploadYB/ReportUrl', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
  });
});
