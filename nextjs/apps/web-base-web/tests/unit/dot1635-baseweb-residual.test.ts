import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) =>
    v === null || v === undefined || v === '' ? '—' : String(v),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { formFields, tableFields, type BaseField } from '@/components/BaseCrudClient';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { isCodeSelectorCleared, parseCodeSelectorOptions } from '@/lib/code-selector';
import { isOptionalTextCleared } from '@/lib/optional-text-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';
const api = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/';

/**
 * dot-1635 — residual form-only chắc chắn (stacked dot-1626):
 * - SysChargeItem form HOSP có zfbl (decimal, âm = tự trả định mức),
 *   jjcl select required EnumSfxmJjcl 1/2/3 (preselect Amount=2),
 *   dwjls (value=1), pzwh, checkbox ssbz/sfbz checked + tsbz,
 *   wjdm, duration, bz — grid gốc không có các cột này nên
 *   hideInTable. Backend ApplyFlag ssbz/tsbz/sfbz sẵn, entity đủ,
 *   GetFormJson FindEntity nạp đủ. xnhybdm form comment/grid hidden
 *   giữ ẩn; badlCode/nbdlCode/flCode không tự mở.
 * - ChargeCategory form mzprintreportcode/mzprintbillcode/
 *   reportdlcode select tùy chọn bindSelect ChargeCategory
 *   GetTreeSelectJson (dlCode), grid không có -> hideInTable.
 *   Chọn rỗng khi sửa gửi null tường minh (BFF giữ null); backend
 *   mzprint* rỗng -> dlCode chính bản ghi, reportdlcode xóa thật.
 * - SysMedicine form-only: ypflCode/pzwh/mrjl/mrpc/mryf/gjybdm/
 *   gjybmc/ybdm/ybgg/kcyjz/bz/pfj/zxdw/bzs/dcxl/mbxl/zbbz/yptssx/
 *   jzlx (EnumBQJZQZ 1/2 required)/jybz (EnumJybz 1..4 required)/
 *   tsypbz; selector đều action đã allowlist. GetFormJson SELECT +
 *   SubmitMedicine UpdateEnityProperties copy đủ. JS gốc chặn
 *   zycls/mzcls/bzs không phải số nguyên >0 -> required step 1.
 *   djdw gốc JS submit = bzdw -> API đồng bộ model.djdw = bzdw.
 *   isKss/kssId (flow kháng sinh SaveKss riêng), xnhybdm hidden,
 *   ybdj (không có trong VO/GetFormJson, post bị bỏ) không mở.
 */
describe('dot-1635 SysChargeItem form-only', () => {
  it('gốc: form đủ 10 field, grid không có, entity + ApplyFlag backend', () => {
    const form = readRepo(`${hosp}SysChargeItem/Form.cshtml`);
    const idx = readRepo(`${hosp}SysChargeItem/Index.cshtml`);
    const ent = readRepo(`${infra}Domain/Entity/Settlement/SysChargeItemEntity.cs`);
    const sett = readRepo(`${api}BaseController.Settlement.cs`);
    for (const f of ['zfbl', 'dwjls', 'pzwh', 'ssbz', 'tsbz', 'sfbz', 'wjdm', 'duration', 'bz']) {
      expect(form, f).toContain(`id="${f}" name="${f}"`);
      expect(idx, f).not.toContain(`name: '${f}'`);
      expect(idx, f).not.toContain(`name: "${f}"`);
    }
    expect(form).toContain('@Html.DropDownList("jjcl", Newtouch.Infrastructure.EnumSfxmJjcl.Amount.ToDescSelectList(((int)Newtouch.Infrastructure.EnumSfxmJjcl.Amount))');
    expect(form).toContain('id="ssbz" name="ssbz" type="checkbox" checked="checked"');
    expect(form).toContain('id="sfbz" name="sfbz" type="checkbox" checked="checked"');
    expect(form).toContain('id="dwjls" name="dwjls" type="text" class="form-control" value="1"');
    expect(ent).toContain('public decimal zfbl { get; set; }');
    expect(ent).toContain('public int? jjcl { get; set; }');
    expect(ent).toContain('public int? dwjls { get; set; }');
    for (const f of ['ssbz', 'tsbz', 'sfbz']) {
      expect(sett).toContain(`ApplyFlag(entity, r, "${f}", isEdit, "0");`);
    }
    const enumDb = readRepo(`${infra}Infrastructure/EnumDB.cs`);
    expect(enumDb).toContain('[Description("Theo thời lượng")]');
    expect(enumDb).toContain('[Description("Theo số lượng")]');
    expect(enumDb).toContain('[Description("Theo diện tích")]');
  });

  it('FE danh-muc-thu-phi: 10 field hideInTable, jjcl required default 2, checkbox default gốc, zfbl allowNegative', () => {
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    for (const s of [
      "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true, hideInTable: true }",
      "name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true",
      "{ value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }",
      "{ name: 'dwjls', label: 'Số lượng đơn vị tính', type: 'number', step: '1', defaultValue: '1', hideInTable: true }",
      "{ name: 'pzwh', label: 'Số đăng ký', hideInTable: true }",
      "{ name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }",
      "{ name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', hideInTable: true }",
      "{ name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }",
      "{ name: 'wjdm', label: 'Mã giá', hideInTable: true }",
      "{ name: 'duration', label: 'Thời lượng (phút)', type: 'number', step: '1', hideInTable: true }",
      "{ name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }",
    ]) {
      expect(page).toContain(s);
    }
    for (const bad of ['flCode', 'badlCode', 'nbdlCode', 'xnhybdm']) {
      expect(page).not.toContain(`name: '${bad}'`);
    }
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('allowNegative?: boolean;');
    expect(client).toContain('(!f.allowNegative && Number(v) < 0)');
    // text/textarea tùy chọn xóa khi sửa gửi '' tường minh như gốc
    expect(isOptionalTextCleared('1', { name: 'pzwh' }, 'abc', '')).toBe(true);
    expect(isOptionalTextCleared('1', { name: 'bz', type: 'textarea' }, 'abc', '')).toBe(true);
    const fields: BaseField[] = [
      { name: 'zfbl', label: 'Tỷ lệ tự trả', hideInTable: true },
      { name: 'zt', label: 'Trạng thái' },
    ];
    expect(tableFields(fields).map((f) => f.name)).toEqual(['zt']);
    expect(formFields(fields).map((f) => f.name)).toEqual(['zfbl', 'zt']);
  });
});

describe('dot-1635 ChargeCategory mzprint/reportdlcode form-only', () => {
  it('gốc + backend: select cây tùy chọn, mzprint rỗng -> dlCode', () => {
    const form = readRepo(`${hosp}ChargeCategory/Form.cshtml`);
    const idx = readRepo(`${hosp}ChargeCategory/Index.cshtml`);
    const sett = readRepo(`${api}BaseController.Settlement.cs`);
    for (const f of ['mzprintreportcode', 'mzprintbillcode', 'reportdlcode']) {
      expect(form, f).toContain(`<select id="${f}" name="${f}" class="form-control">`);
      expect(form, f).toContain(`$("#${f}").bindSelect({`);
      expect(idx, f).not.toContain(f);
    }
    expect(sett).toContain('entity.mzprintreportcode = entity.dlCode;');
    expect(sett).toContain('entity.mzprintbillcode = entity.dlCode;');
  });

  it('FE nhom-thu-phi: 3 select hideInTable codeSelector cây dlCode, xóa khi sửa null qua BFF', () => {
    const page = read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx');
    for (const f of ['mzprintreportcode', 'mzprintbillcode', 'reportdlcode']) {
      expect(page).toContain(
        `name: '${f}', label:`,
      );
      expect(page).toContain(
        `'${f}'`,
      );
    }
    expect(page.match(/hideInTable: true, codeSelector: \{ action: 'ChargeCategory_GetTreeSelectJson'/g)).toHaveLength(3);
    expect(isCodeSelectorCleared('5', false, '01', '')).toBe(true);
    expect(isCodeSelectorCleared('5', true, '01', '')).toBe(false);
    const out = sanitizeBasePayload({
      entity: {
        mzprintreportcode: null,
        mzprintbillcode: null,
        reportdlcode: null,
        dlCode: '01',
        flCode: null,
      },
    }) as { entity: Record<string, unknown> };
    expect(out.entity.mzprintreportcode).toBeNull();
    expect(out.entity.mzprintbillcode).toBeNull();
    expect(out.entity.reportdlcode).toBeNull();
    expect(out.entity.dlCode).toBe('01');
    expect('flCode' in out.entity).toBe(false);
    const opts = parseCodeSelectorOptions(
      [{ id: '01', text: 'Thuốc', value: '01', parentId: null }],
      { valueFields: ['id', 'value'], labelFields: ['text'], tree: true },
    );
    expect(opts.map((o) => o.value)).toEqual(['01']);
  });
});

describe('dot-1635 SysMedicine form-only', () => {
  it('gốc: form + selector binding + JS reg zycls/mzcls/bzs + djdw=bzdw; SELECT/copy backend đủ', () => {
    const form = readRepo(`${hosp}SysMedicine/SysMedicineAdd.cshtml`);
    for (const f of [
      'ypflCode', 'pzwh', 'mrjl', 'mrpc', 'mryf', 'gjybdm', 'gjybmc',
      'ybdm', 'ybgg', 'kcyjz', 'bz', 'pfj', 'zxdw', 'bzs', 'dcxl',
      'mbxl', 'zbbz', 'yptssx', 'tsypbz',
    ]) {
      expect(form, f).toContain(`id="${f}"`);
    }
    expect(form).toContain('@Html.DropDownList("jzlx", Newtouch.Infrastructure.EnumBQJZQZ.Day.ToDescSelectList()');
    expect(form).toContain('@Html.DropDownList("jybz", Newtouch.Infrastructure.EnumJybz.Gjy.ToDescSelectList()');
    expect(form).toContain('param: { code: "MedicineTenderMethod" }');
    expect(form).toContain('param: { code: "XT_YP_TSSX" }');
    expect(form).toContain('param: { code: "tsypbz" }');
    expect(form).toContain('url: "GetPcSelectJson"');
    expect(form).toContain("url: '/SysMedicine/GetUsageFloat'");
    expect(form).toContain("url: '/SysMedicineClassification/GetListSelectJson'");
    expect(form).toContain('postData["djdw"] = postData["bzdw"];');
    for (const f of ['zycls', 'mzcls', 'bzs']) {
      expect(form).toContain(`if (!reg.test($("#${f}").val()))`);
    }
    const dmn = readRepo(`${infra}DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs`);
    for (const c of ['d.pzwh', 'd.mrjl', 'd.mrpc', 'd.mryf', 'd.gjybdm', 'd.gjybmc', 'd.ybdm', 'd.ybgg', 'kcyjz', 'x.bz', 'x.pfj', 'x.zxdw', 'x.bzs', 'd.dcxl', 'd.mbxl', 'd.zbbz', 'd.yptssx', 'd.jzlx', 'x.jybz', 'x.tsypbz', 'd.ypflCode']) {
      expect(dmn, c).toContain(c);
    }
    for (const c of ['modelypsx.pzwh = model.pzwh;', 'modelyp.bzs = model.bzs;', 'modelyp.zxdw = model.zxdw;', 'modelypsx.jzlx = model.jzlx;', 'modelyp.jybz = model.jybz;', 'modelyp.tsypbz = model.tsypbz;']) {
      expect(dmn, c).toContain(c);
    }
    const pharm = readRepo(`${api}BaseController.Pharmacy.cs`);
    expect(pharm).toContain('model.djdw = model.bzdw;');
    const enumDb = readRepo(`${infra}Infrastructure/EnumDB.cs`);
    expect(enumDb).toContain('[Description("Làm tròn theo ngày")]');
    expect(enumDb).toContain('[Description("Thuốc cơ bản quốc gia")]');
  });

  it('FE danh-muc-thuoc: 21 field hideInTable, jzlx/jybz/bzs required, selector allowlist, không mở isKss/kssId/xnhybdm/ybdj', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    for (const s of [
      "name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicineClassification_GetListSelectJson', valueFields: ['ypflCode'], labelFields: ['ypflmc'] }",
      "{ name: 'pzwh', label: 'Số đăng ký', hideInTable: true }",
      "{ name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true }",
      "name: 'mrpc', label: 'Tần suất mặc định', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicine_GetPcSelectJson', valueFields: ['id'], labelFields: ['text'] }",
      "name: 'mryf', label: 'Cách dùng mặc định', type: 'select', hideInTable: true, codeSelector: { action: 'SysMedicine_GetUsageFloat', valueFields: ['yfCode'], labelFields: ['yfmc'] }",
      "{ name: 'gjybdm', label: 'Mã BHYT quốc gia', hideInTable: true }",
      "{ name: 'gjybmc', label: 'Tên BHYT quốc gia', hideInTable: true }",
      "{ name: 'ybdm', label: 'Mã BHYT tỉnh', hideInTable: true }",
      "{ name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true }",
      "{ name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', type: 'number', step: '1', hideInTable: true, placeholder: 'Đặt giá trị theo đơn vị nhỏ nhất' }",
      "{ name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }",
      "{ name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', blurDecimals: 4, hideInTable: true }", // dot-1773 blurDecimals pfjOnBlur goc
      "{ name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true }",
      "{ name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi kho thuốc phải lớn hơn 0 số nguyên!', hideInTable: true, placeholder: 'Hệ số chuyển đổi kho thuốc' }",
      "{ name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }", // dot-1793 decimalOnly oninput goc
      "{ name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }", // dot-1793 decimalOnly oninput goc
      "params: { code: 'MedicineTenderMethod' }",
      "params: { code: 'XT_YP_TSSX' }",
      "params: { code: 'tsypbz' }",
      "name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true",
      "{ value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }",
      "name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true",
      "{ value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }",
      "{ name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi nội trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi nội trú' }",
      "{ name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi ngoại trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi ngoại trú' }",
      "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true }",
    ]) {
      expect(page).toContain(s);
    }
    for (const bad of ['isKss', 'kssId', 'xnhybdm', 'ybdj', 'flCode', 'badlCode', 'nbdlCode']) {
      expect(page).not.toContain(`name: '${bad}'`);
    }
    const actions = read('src/lib/base-actions.ts');
    for (const a of [
      'SysMedicineClassification_GetListSelectJson',
      'SysMedicine_GetPcSelectJson',
      'SysMedicine_GetUsageFloat',
      'ItemsData_GetSelectJson',
    ]) {
      expect(actions).toContain(`'${a}':`);
    }
    const out = sanitizeBasePayload({
      entity: { mrpc: null, mryf: null, ypflCode: null, zbbz: null, yptssx: null, tsypbz: null, ypCode: 'A' },
    }) as { entity: Record<string, unknown> };
    for (const f of ['mrpc', 'mryf', 'ypflCode', 'zbbz', 'yptssx', 'tsypbz']) {
      expect(out.entity[f], f).toBeNull();
    }
    expect(out.entity.ypCode).toBe('A');
  });
});
