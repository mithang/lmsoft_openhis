// dot-1660: BaseHosp residual cot audit sfdl/sfxm/yzpc (residual
// dot-1656). Goc HOSP.Web ChargeCategory/Index + SysChargeItem/Index
// + SysMedicalOrderFrequency/Index va CommonLibrary/Index gridList2
// (sfdl) / gridList4 (sfxm) / gridList5 (yzpc) deu co cot CreatorCode
// Nguoi tao, CreateTime Thoi gian tao, LastModifierCode Sua cuoi,
// LastModifyTime Thoi gian sua cuoi; 6 form goc (ChargeCategory/Form,
// SysChargeItem/Form, SysMedicalOrderFrequency/Form +
// SysCommonChargeCategoryForm, ChargeItemForm,
// SysMedicalOrderFrequencyForm cua CommonLibrary) khong co input
// audit -> cot-only hideInForm (khong vao payload, backend tu ghi).
// - Tab sfdl/sfxm/yzpc thu vien chung + 5 trang thuong cung entity
//   (phan-loai-phi; danh-muc-thu-phi/vat-tu/hang-muc-phi;
//   tan-suat-y-lenh): them 4 audit hideInForm.
// - phan-loai-phi thieu han sn Thue suat + px Thu tu (luoi + form
//   ChargeCategory goc deu co, tab sfdl da co) -> them sn number
//   step any + px number step 1 dang form (preload GetFormJson entity
//   co sn/px, submit Ent ghi dung; truoc day sua ghi null de sn/px cu
//   qua merge old? Ent merge old giu field vang mat nen chi la thieu
//   cot/input, khong mat du lieu).
// - yzpc luoi/form goc khong px -> khong them px. px sfdl/sfxm da co.
// - Backend khong sua: ChargeCategory list tra entity (ca ban Base)
//   qua TreeRow JObject.FromObject, SysChargeItem list select a.*
//   vao VO ke thua entity, yzpc list tra entity; ca 3 entity deu co
//   prop audit (ChargeCategory them sn/px).
// Residual: mrpc/mryf/ypflCode/jx FK catalog thuoc, isKss/kssId + tab
// khang sinh, zxks tab sfxm, ypsxCode/kssCode dieu kien, sslx Surgery.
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
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));

const AUDIT = [
  "{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }",
  "{ name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }",
  "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
  "{ name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }",
];
const NAMES = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'];
const PAGES = [
  'thanh-toan/phan-loai-phi',
  'du-lieu-co-ban/danh-muc-thu-phi',
  'du-lieu-co-ban/vat-tu',
  'thanh-toan/hang-muc-phi',
  'thanh-toan/tan-suat-y-lenh',
];

describe('dot-1660 cot audit sfdl/sfxm/yzpc BaseHosp', () => {
  it('goc: luoi thuong + CommonLibrary co audit, form khong input audit', () => {
    for (const grid of [
      'Newtouch.HIS.Base.HOSP.Web/Views/ChargeCategory/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/SysChargeItem/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalOrderFrequency/Index.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/Index.cshtml',
    ]) {
      const src = hosp(grid);
      for (const name of NAMES) expect(src).toContain(`name: '${name}'`);
    }
    for (const form of [
      'Newtouch.HIS.Base.HOSP.Web/Views/ChargeCategory/Form.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/SysChargeItem/Form.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalOrderFrequency/Form.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/ChargeItemForm.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml',
    ]) {
      const src = hosp(form);
      for (const name of NAMES) expect(src).not.toContain(`name="${name}"`);
    }
    // sn/px: form+luoi ChargeCategory goc co; yzpc luoi khong px
    const ccForm = hosp('Newtouch.HIS.Base.HOSP.Web/Views/ChargeCategory/Form.cshtml');
    expect(ccForm).toContain('name="sn"');
    expect(ccForm).toContain('name="px"');
    const yzpcGrid = hosp(
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicalOrderFrequency/Index.cshtml',
    );
    expect(yzpcGrid).not.toContain("name: 'px'");
  });

  it('FE 5 trang thuong: audit hideInForm dung 1 lan', () => {
    for (const rel of PAGES) {
      const src = page(rel);
      for (const f of AUDIT) expect(src).toContain(f);
      for (const name of NAMES) {
        expect(src.split(`name: '${name}'`).length - 1).toBe(1);
      }
    }
    // phan-loai-phi: sn/px form number, khong hideInForm/hideInTable
    const phanLoai = page('thanh-toan/phan-loai-phi');
    expect(phanLoai).toContain(
      "{ name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', submitEmptyAsZero: true, placeholder: 'Giữ tối đa 4 chữ số thập phân' }", // dot-1749 sn rong gui 0
    );
    expect(phanLoai).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }",
    );
    // tan-suat: khong px (goc khong co)
    expect(page('thanh-toan/tan-suat-y-lenh')).not.toContain("name: 'px'");
  });

  it('FE tab sfdl/sfxm/yzpc: audit hideInForm dung 1 lan, px giu nguyen', () => {
    for (const key of ['sfdl', 'sfxm', 'yzpc'] as const) {
      const fields = commonLibraryTabConfigs[key].fields;
      const byName = new Map(fields.map((f) => [f.name, f]));
      for (const name of NAMES) {
        expect(fields.filter((f) => f.name === name)).toHaveLength(1);
        expect(byName.get(name)?.hideInForm).toBe(true);
        expect(byName.get(name)?.hideInTable).toBeUndefined();
        expect(byName.get(name)?.required).toBeUndefined();
      }
    }
    // px sfdl/sfxm form cu giu, yzpc khong px
    for (const key of ['sfdl', 'sfxm'] as const) {
      const px = commonLibraryTabConfigs[key].fields.find((f) => f.name === 'px');
      expect(px?.hideInForm).toBeUndefined();
    }
    expect(
      commonLibraryTabConfigs.yzpc.fields.some((f) => f.name === 'px'),
    ).toBe(false);
  });

  it('backend san: entity co audit, list tra entity/a.* khong cat cot', () => {
    for (const ent of [
      'Domain/Entity/Settlement/SysChargeCategoryEntity.cs',
      'Domain/Entity/Settlement/SysChargeCategoryBaseEntity.cs',
      'Domain/Entity/Settlement/SysChargeItemEntity.cs',
      'Domain/Entity/PharmacyDrugStorage/SysMedicalOrderFrequencyEntity.cs',
    ]) {
      const src = hosp(`Newtouch.HIS.Base.Infrastructure/${ent}`);
      for (const prop of NAMES) expect(src).toContain(` ${prop} { get; set; }`);
    }
    const cc = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeCategoryEntity.cs',
    );
    expect(cc).toContain('decimal? sn { get; set; }');
    expect(cc).toContain('int? px { get; set; }');
    // sfdl: repo tra entity list, controller TreeRow serialize toan entity
    expect(
      hosp(
        'Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysChargeCategoryBaseRepo.cs',
      ),
    ).toContain('IList<SysChargeCategoryBaseEntity> GetList(string orgId)');
    expect(
      hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs'),
    ).toContain('JObject.FromObject(entity, EntitySerializer)');
    // sfxm: list select a.* vao VO ke thua SysChargeItemEntity
    expect(
      hosp(
        'Newtouch.HIS.Base.Infrastructure/DomainServices/Settlement/SysChargeItemDmnService.cs',
      ),
    ).toContain('select a.*, b.dlmc sfdlmc');
    expect(
      hosp(
        'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysChargeItemVO.cs',
      ),
    ).toContain('class SysChargeItemVO : SysChargeItemEntity');
    // yzpc: list tra entity
    expect(
      hosp(
        'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicalOrderFrequencyRepo.cs',
      ),
    ).toContain('List<SysMedicalOrderFrequencyEntity> GetOrderFrequencyList');
  });

  it('excluded giu nguyen: uploadYB/ReportUrl', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
  });
});
