// dot-1684: BaseHosp residual FK/catalog thuoc chac chan tu goc
// HOSP.Web SysMedicine/SysMedicineAdd + CommonLibrary/
// SysCommonMedicineAdd + SysCommonStuffAdd:
// - mrpc Tan suat mac dinh: select bindSelect GetPcSelectJson ca 3
//   form (controller goc OrganizeId session, id=yzpcCode/text=yzpcmc)
//   -> FE select optionsAction SysMedicine_GetPcSelectJson (2 trang
//   thuoc) / CommonLibrary_GetPcSelectJson (tab yp/hc), hideInTable
//   (luoi goc khong cot mrpc).
// - mryf Cach dung mac dinh: floating mryfmc + hidden mryf,
//   /SysMedicine/GetUsageFloat (xt_ypyf zt='1', yfCode/yfmc) -> FE
//   select optionsAction SysMedicine_GetUsageFloat yfCode/yfmc,
//   hideInTable, ca 4 config.
// - ypflCode Phan loai thuoc: floating ypflMc + hidden ypflCode,
//   /SysMedicineClassification/GetListSelectJson (xt_ypfl zt='1')
//   chi 2 form thuoc; form Stuff KHONG co input ypflMc/ypflCode
//   (chi script floating chet) -> tab hc khong them ypflCode.
// - jx Dang bao che: floating jxmc required + hidden jx,
//   /SysMedicineFormulation/GetListSelectJson (xt_ypjx zt='1',
//   jxCode/jxmc) -> FE jx text tho thanh select catalog
//   hideInTable ca 4 config (cot ten jxmc hideInForm giu o 2 trang
//   thuoc); khong required vi goc chi jxmc text required, go tay
//   khong chon van luu duoc jx rong.
// Backend khong sua: API + allowlist BFF da co san 5 action options,
// SysMedicineVO du prop mrpc/mryf/ypflCode/jx, GetFormJson thuong +
// Base select du (d.mrpc/d.mryf/g.yfmc mryfmc/d.ypflCode/x.jx),
// SubmitMedicine 3 duong ghi gan du 4 field; ypflMc/mryfmc/jxmc chi
// VO hien thi, khong ghi.
// Residual giu nguyen: isKss/kssId + tab khang sinh (khong them
// isKss don le: goc SaveKss truoc + validate kssType1 khi isKss=1,
// them rieng tao isKss=1 khong kssId); don vi bzdw/jldw/zycldw/
// mzcldw/zxdw text tu do + floating goi y ypdwmc (select catalog
// hep hon goc, can combobox); zxks tab sfxm, sslx Surgery.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { liveOptionsFromRows } from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));

const JX =
  "{ name: 'jx', label: 'Dạng bào chế', type: 'select', hideInTable: true, required: true, optionsAction: 'SysMedicineFormulation_GetListSelectJson', optionsValueField: 'jxCode', optionsLabelField: 'jxmc' }";
const YPFL =
  "{ name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', hideInTable: true, optionsAction: 'SysMedicineClassification_GetListSelectJson', optionsValueField: 'ypflCode', optionsLabelField: 'ypflmc' }";
const MRYF =
  "{ name: 'mryf', label: 'Cách dùng mặc định', type: 'select', hideInTable: true, optionsAction: 'SysMedicine_GetUsageFloat', optionsValueField: 'yfCode', optionsLabelField: 'yfmc' }";
const mrpc = (action: string) =>
  `{ name: 'mrpc', label: 'Tần suất mặc định', type: 'select', hideInTable: true, optionsAction: '${action}' }`;
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('dot-1684 FK/catalog thuốc BaseHosp', () => {
  it('gốc: 3 form mrpc/mryf/jx, ypfl chỉ 2 form thuốc, Stuff không input phân loại', () => {
    const forms = [
      'Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
      'Newtouch.HIS.Base.HOSP.Web/Views/CommonLibrary/SysCommonStuffAdd.cshtml',
    ].map(hosp);
    for (const form of forms) {
      expect(form).toContain('<select id="mrpc" name="mrpc"');
      expect(form).toContain('$("#mrpc").bindSelect({');
      expect(form).toContain('url: "GetPcSelectJson"');
      expect(form).toContain('name="mryfmc"');
      expect(form).toContain('name="mryf"');
      expect(form).toContain("url: '/SysMedicine/GetUsageFloat'");
      expect(form).toContain('name="jxmc"');
      expect(form).toContain('name="jx"');
      expect(form).toContain("url: '/SysMedicineFormulation/GetListSelectJson'");
      // isKss/kssId gốc có; dot-1737 FE 2 trang thuốc đã thêm, yp/hc còn residual
      expect(form).toContain('name="isKss"');
      expect(form).toContain('name="kssId"');
    }
    for (const form of forms.slice(0, 2)) {
      expect(form).toContain('name="ypflMc"');
      expect(form).toContain('name="ypflCode"');
      expect(form).toContain("url: '/SysMedicineClassification/GetListSelectJson'");
    }
    expect(forms[2]).not.toContain('name="ypflMc"');
    expect(forms[2]).not.toContain('name="ypflCode"');
    const grid = hosp('Newtouch.HIS.Base.HOSP.Web/Views/SysMedicine/Index.cshtml');
    // dot-1994: chi luoi chinh — ypflCode nam o colModel floating
    // selector phan loai (sau $('#ypflMc')), khong phai cot luoi chinh.
    const mainGrid = grid.split("$('#ypflMc').newtouchFloatingSelector")[0];
    for (const col of ['mrpc', 'mryf', 'ypflCode', 'jx', 'jxmc', 'isKss']) {
      expect(mainGrid).not.toMatch(new RegExp(`name: ['"]${col}['"]`));
    }
    expect(grid).toContain("colModel: [{ label: 'Mã', name: 'ypflCode', hidden: true }");
  });

  it('FE 2 trang thuốc + tab yp: jx/ypflCode/mrpc/mryf select đúng action, ×1', () => {
    for (const rel of ['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc']) {
      const src = page(rel);
      for (const f of [JX, YPFL, MRYF, mrpc('SysMedicine_GetPcSelectJson')]) {
        expect(count(src, f)).toBe(1);
      }
      // dot-1737: tab khang sinh da lam o 2 trang thuoc (isKss +
      // subfield showWhen, kssId suy tu SubmitKssForm khong phai field)
      expect(src).toContain("name: 'isKss'");
      expect(src).not.toContain("name: 'kssId'");
      // dot-1714: combobox don vi free-text da lam (5 field/trang)
      expect(count(src, "suggestionsAction: 'SysMedicineUnit_GetListSelectJson'")).toBe(5);
    }
    const yp = page('he-thong/thu-vien-chung');
    for (const f of [JX, YPFL, MRYF, mrpc('CommonLibrary_GetPcSelectJson')]) {
      expect(count(yp, f)).toBe(1);
    }
    // dot-1759: tab yp da co tab khang sinh nhu SysCommonMedicineAdd goc
    expect(yp).toContain("name: 'isKss'");
    expect(yp).not.toContain("name: 'kssId'");
  });

  it('FE tab hc: jx/mrpc/mryf select, không ypflCode/kssId, có isKss (dot-1759)', () => {
    const hc = commonLibraryTabConfigs.hc.fields;
    const byName = new Map(hc.map((f) => [f.name, f]));
    expect(byName.get('jx')).toMatchObject({
      label: 'Dạng bào chế',
      type: 'select',
      hideInTable: true,
      optionsAction: 'SysMedicineFormulation_GetListSelectJson',
      optionsValueField: 'jxCode',
      optionsLabelField: 'jxmc',
    });
    expect(byName.get('mrpc')).toMatchObject({
      label: 'Tần suất mặc định',
      type: 'select',
      hideInTable: true,
      optionsAction: 'CommonLibrary_GetPcSelectJson',
    });
    expect(byName.get('mryf')).toMatchObject({
      label: 'Cách dùng mặc định',
      type: 'select',
      hideInTable: true,
      optionsAction: 'SysMedicine_GetUsageFloat',
      optionsValueField: 'yfCode',
      optionsLabelField: 'yfmc',
    });
    for (const name of ['ypflCode', 'kssId']) {
      expect(byName.has(name)).toBe(false);
    }
    for (const name of ['jx', 'mrpc', 'mryf']) {
      expect(hc.filter((f) => f.name === name)).toHaveLength(1);
      // dot-2469: jxmc required gốc -> jx required; mrpc/mryf tùy chọn.
      expect(byName.get(name)?.required).toBe(name === 'jx' ? true : undefined);
      expect(byName.get(name)?.hideInForm).toBeUndefined();
    }
  });

  it('backend sẵn: API/BFF options + VO + form select + 3 đường ghi', () => {
    const pharmacy = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs',
    );
    expect(pharmacy).toContain('[HttpPost("SysMedicine_GetPcSelectJson")]');
    expect(pharmacy).toContain('new { id = item.yzpcCode, text = item.yzpcmc }');
    expect(pharmacy).toContain('[HttpPost("SysMedicine_GetUsageFloat")]');
    const sys2 = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs');
    expect(sys2).toContain('[HttpPost("CommonLibrary_GetPcSelectJson")]');
    const catalog = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    expect(catalog).toContain('[HttpPost("SysMedicineClassification_GetListSelectJson")]');
    expect(catalog).toContain('[HttpPost("SysMedicineFormulation_GetListSelectJson")]');
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    for (const line of [
      "'SysMedicine_GetPcSelectJson': 'rows'",
      "'CommonLibrary_GetPcSelectJson': 'rows'",
      "'SysMedicineClassification_GetListSelectJson': 'rows'",
      "'SysMedicineFormulation_GetListSelectJson': 'rows'",
      "'SysMedicine_GetUsageFloat': 'rows'",
    ]) {
      expect(actions).toContain(line);
    }
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs',
    );
    for (const prop of ['mrpc', 'mryf', 'ypflCode', 'jx']) {
      expect(vo).toContain(` ${prop} { get; set; }`);
    }
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    const common = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/CommonLibrayDmnService.cs',
    );
    for (const src of [dmn, common]) {
      expect(src).toContain('d.mrpc');
      expect(src).toContain('d.mryf');
      expect(src).toContain('d.ypflCode');
      expect(src).toContain('x.jx');
    }
    // 3 đường ghi (thường/Base tạo/Base sửa) đều gán 4 field
    for (const assign of [
      '= model.mrpc;',
      '= model.mryf;',
      '= model.ypflCode;',
      '= model.jx;',
    ]) {
      expect(count(dmn, assign)).toBe(3);
    }
    expect(dmn).toContain("select * from xt_ypyf(nolock) where zt = '1'");
    const classification = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineClassificationRepo.cs',
    );
    expect(classification).toContain("select * from xt_ypfl(nolock) where zt = '1'");
    const formulation = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineFormulationRepo.cs',
    );
    expect(formulation).toContain("select * from xt_ypjx(nolock) where zt = '1'");
  });

  it('helper options: id/text pc + entity ypfl/jx/yf', () => {
    expect(liveOptionsFromRows([{ id: 'QD', text: 'Mỗi ngày 1 lần' }])).toEqual([
      { value: 'QD', label: 'Mỗi ngày 1 lần' },
    ]);
    expect(
      liveOptionsFromRows([{ ypflCode: '01', ypflmc: 'Kháng sinh' }], 'ypflCode', 'ypflmc'),
    ).toEqual([{ value: '01', label: 'Kháng sinh' }]);
    expect(
      liveOptionsFromRows([{ jxCode: 'V', jxmc: 'Viên nén' }], 'jxCode', 'jxmc'),
    ).toEqual([{ value: 'V', label: 'Viên nén' }]);
    expect(
      liveOptionsFromRows([{ yfCode: 'U', yfmc: 'Uống' }], 'yfCode', 'yfmc'),
    ).toEqual([{ value: 'U', label: 'Uống' }]);
  });

  it('excluded giữ nguyên: uploadYB/ReportUrl', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
  });
});
