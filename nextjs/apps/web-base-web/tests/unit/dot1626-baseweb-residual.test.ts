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

import { cellDisplayValue, formFields, tableFields } from '@/components/BaseCrudClient';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { isOptionalTextCleared } from '@/lib/optional-text-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1626 — residual chắc chắn SysChargeItem / ChargeCategory /
 * User Description / SysMedicine columns (sau dot-1613):
 * - SysChargeItem grid+form HOSP có gg/ybdm/gjybdm/gjybmc/sccj text
 *   tùy chọn, zfxz select required EnumZFXZv2 (1/4/5/6, formatter grid
 *   0..6), cxjje number tùy chọn (formatter 0/null -> 0.00), px.
 *   List SELECT a.* (VO : entity) + GetFormJson FindEntity nạp đủ.
 * - ChargeCategory grid dllb (formatter 1/2/3) + fjmc + sn (null->0)
 *   + px; form dllb/fjCode select required (EnumSfdlDllb 1..3,
 *   EnumSffjdlCode 1001..1007, fjmc backend suy từ fjCode) + px/sn.
 *   fjCode chỉ form (hideInTable), fjmc chỉ cột (hideInForm).
 *   List/form IQueryable/FindEntity entity nạp đủ.
 * - User grid Description (Ghi chú nhân viên, SELECT c.[Description]
 *   Sys_Staff, SysUserVO.Description); form gốc không có nên
 *   hideInForm. Id/OrganizeId hidden gốc giữ ẩn.
 * - SysMedicine grid mzcls/zycls/djdw/zfbl/ycmc/ypbzdm/mzzybz
 *   (formatter 0/1/2 else Khác)/cxjje (0/null -> 0.00), spm hidden
 *   grid nhưng form text tùy chọn (hideInTable); form còn
 *   mzcls/zycls/zfbl number tùy chọn + ycmc text (nhãn * nhưng class
 *   không required nên tùy chọn); djdw/ypbzdm/mzzybz không có input
 *   form nên hideInForm (cxjje sửa dot-1752: input alias ybdj nạp
 *   data.cxjje nên vào form). SELECT list+form nạp đủ x.* các cột.
 * flCode/badlCode/nbdlCode không tự mở allowlist.
 */
describe('dot-1626 BaseWeb SysChargeItem gg/ybdm/gjybdm/gjybmc/sccj/zfxz/cxjje/px', () => {
  it('gốc: grid + form + entity + SELECT a.*', () => {
    const idx = readRepo(`${hosp}SysChargeItem/Index.cshtml`);
    const form = readRepo(`${hosp}SysChargeItem/Form.cshtml`);
    const ent = readRepo(`${infra}Domain/Entity/Settlement/SysChargeItemEntity.cs`);
    const svc = readRepo(`${infra}DomainServices/Settlement/SysChargeItemDmnService.cs`);
    for (const f of ['gg', 'ybdm', 'gjybdm', 'gjybmc', 'sccj', 'cxjje', 'px']) {
      // Grid gốc trộn name: 'x' / name: "x" (ybdm/gjybdm nháy kép).
      expect(idx, f).toMatch(new RegExp(`name: ['"]${f}['"]`));
      expect(form, f).toContain(`id="${f}" name="${f}"`);
    }
    expect(idx).toContain('name: "zfxz"');
    expect(form).toContain('@Html.DropDownList("zfxz", Newtouch.Infrastructure.EnumZFXZv2.ZF.ToDescSelectList()');
    expect(ent).toContain('public string gg { get; set; }');
    expect(ent).toContain('public string zfxz { get; set; }');
    expect(ent).toContain('public int? px { get; set; }');
    expect(svc).toContain('select a.*, b.dlmc sfdlmc');
  });

  it('FE danh-muc-thu-phi: đủ 8 field, zfxz select required + nhãn legacy, cxjje/px number', () => {
    const page = read('src/app/danh-muc-thu-phi/page.tsx');
    for (const s of [
      "{ name: 'gg', label: 'Quy cách' }",
      "{ name: 'ybdm', label: 'Mã BHYT' }",
      "{ name: 'gjybdm', label: 'Mã BHYT quốc gia' }",
      "{ name: 'gjybmc', label: 'Tên BHYT quốc gia' }",
      "{ name: 'sccj', label: 'Nhà sản xuất' }",
      "{ name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', digitsOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }", // dot-1773 digitsOnly oninput goc
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }",
    ]) {
      expect(page).toContain(s);
    }
    expect(page).toContain(
      "name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }], valueLabels: { '0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại', '3': 'Tự túc hoàn toàn', '4': 'Loại A', '5': 'Loại B', '6': 'Loại C' }",
    );
    const order = ['sfxmmc', 'gg', 'ybdm', 'gjybdm', 'gjybmc', 'sccj'];
    for (let i = 1; i < order.length; i++) {
      expect(page.indexOf(`name: '${order[i - 1]}'`)).toBeLessThan(
        page.indexOf(`name: '${order[i]}'`),
      );
    }
    expect(page.indexOf("name: 'px'")).toBeLessThan(page.indexOf("{ name: 'zt', label: 'Trạng thái' }"));
    const zfxz = {
      name: 'zfxz',
      valueLabels: {
        '0': 'Được thanh toán', '1': 'Tự trả', '2': 'Tự trả theo loại',
        '3': 'Tự túc hoàn toàn', '4': 'Loại A', '5': 'Loại B', '6': 'Loại C',
      },
    };
    expect(cellDisplayValue(zfxz, '0')).toBe('Được thanh toán');
    expect(cellDisplayValue(zfxz, 6)).toBe('Loại C');
    const cxjje = { name: 'cxjje', valueLabels: { '0': '0.00', '': '0.00' } };
    expect(cellDisplayValue(cxjje, 0)).toBe('0.00');
    expect(cellDisplayValue(cxjje, null)).toBe('0.00');
    expect(cellDisplayValue(cxjje, 1500)).toBe('1500');
  });
});

describe('dot-1626 BaseWeb ChargeCategory dllb/fjCode/fjmc/px/sn', () => {
  it('gốc: grid dllb/fjmc/sn/px, form dllb/fjCode required + enum, entity + fjmc map backend', () => {
    const idx = readRepo(`${hosp}ChargeCategory/Index.cshtml`);
    const form = readRepo(`${hosp}ChargeCategory/Form.cshtml`);
    const ent = readRepo(`${infra}Domain/Entity/Settlement/SysChargeCategoryEntity.cs`);
    const enumDb = readRepo(`${infra}Infrastructure/EnumDB.cs`);
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(idx).toContain('name: "dllb"');
    for (const f of ['fjmc', 'sn', 'px']) expect(idx, f).toContain(`name: '${f}'`);
    expect(form).toContain('@Html.DropDownList("dllb", Newtouch.Infrastructure.EnumSfdlDllb.yp.ToDescSelectList()');
    expect(form).toContain('@Html.DropDownList("fjCode", Newtouch.Infrastructure.EnumSffjdlCode.ypf.ToDescSelectList()');
    expect(form).toContain('id="px" name="px"');
    expect(form).toContain('id="sn" name="sn"');
    expect(ent).toContain('public int? dllb { get; set; }');
    expect(ent).toContain('public string fjCode { get; set; }');
    expect(ent).toContain('public string fjmc { get; set; }');
    expect(ent).toContain('public decimal? sn { get; set; }');
    expect(enumDb).toContain('yp = 1');
    expect(enumDb).toContain('ypf=1001');
    expect(api).toContain('entity.fjmc = GetFjmcByCode(fjCodeVal, org, keyValue);');
  });

  it('FE nhom-thu-phi: dllb select required, fjCode hideInTable required 1001..1007, fjmc hideInForm, px/sn number', () => {
    const page = read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx');
    expect(page).toContain(
      "name: 'dllb', label: 'Loại nhóm lớn', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc' }, { value: '2', label: 'Hạng mục điều trị' }, { value: '3', label: 'Hạng mục không điều trị' }], valueLabels: { '1': 'Thuốc', '2': 'Hạng mục điều trị', '3': 'Hạng mục không điều trị' }",
    );
    expect(page).toContain(
      "name: 'fjCode', label: 'Phân loại sở thuộc', type: 'select', required: true, hideInTable: true",
    );
    for (const v of ['1001', '1002', '1003', '1004', '1005', '1006', '1007']) {
      expect(page).toContain(`{ value: '${v}'`);
    }
    expect(page).toContain("{ name: 'fjmc', label: 'Phân loại sở thuộc', hideInForm: true }");
    expect(page).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }");
    expect(page).toContain(
      "{ name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', valueLabels: { '': '0' }, placeholder: 'Giữ tối đa 4 chữ số thập phân' }",
    );
    // Chỉ xét đoạn fields: searchFields zt dot-1678 đứng trước fields.
    const fieldsSeg = page.slice(page.indexOf('fields: [{'));
    const order = ['ParentId', 'dllb', 'fjCode', 'fjmc', 'mzzybz', 'px', 'sn', 'zt'];
    for (let i = 1; i < order.length; i++) {
      expect(fieldsSeg.indexOf(`name: '${order[i - 1]}'`)).toBeLessThan(
        fieldsSeg.indexOf(`name: '${order[i]}'`),
      );
    }
    const fields = [
      { name: 'dllb', label: 'Loại nhóm lớn', type: 'select' as const, required: true },
      { name: 'fjCode', label: 'Phân loại sở thuộc', type: 'select' as const, required: true, hideInTable: true },
      { name: 'fjmc', label: 'Phân loại sở thuộc', hideInForm: true },
    ];
    expect(tableFields(fields).map((f) => f.name)).toEqual(['dllb', 'fjmc']);
    expect(formFields(fields).map((f) => f.name)).toEqual(['dllb', 'fjCode']);
    const sn = { name: 'sn', valueLabels: { '': '0' } };
    expect(cellDisplayValue(sn, null)).toBe('0');
    expect(cellDisplayValue(sn, 0.05)).toBe('0.05');
  });
});

describe('dot-1626 BaseWeb User Description + SysMedicine columns', () => {
  it('User: grid Description SELECT Sys_Staff, form gốc không có -> FE hideInForm sau Locked', () => {
    const idx = readRepo(`${hosp}User/Index.cshtml`);
    const form = readRepo(`${hosp}User/Form.cshtml`);
    const svc = readRepo(`${infra}DomainServices/SystemManage/SysUserDmnService.cs`);
    const vo = readRepo(`${infra}Domain/ValueObjects/SysUserVO.cs`);
    expect(idx).toContain("{ label: 'Ghi chú nhân viên', name: 'Description'");
    expect(form).not.toContain('id="Description"');
    expect(svc).toContain('c.[Description]');
    expect(vo).toContain('public string Description { get; set; }');
    const page = read('src/app/quan-tri/nguoi-dung/page.tsx');
    expect(page).toContain(
      "{ name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }",
    );
    expect(page.indexOf("name: 'Locked'")).toBeLessThan(page.indexOf("name: 'Description'"));
    expect(page.indexOf("name: 'Description'")).toBeLessThan(page.indexOf("name: 'px'"));
  });

  it('SysMedicine gốc: grid mzcls/zycls/djdw/zfbl/ycmc/ypbzdm/mzzybz/cxjje + spm hidden, form spm/ycmc/mzcls/zycls/zfbl, SELECT nạp đủ', () => {
    const idx = readRepo(`${hosp}SysMedicine/Index.cshtml`);
    const form = readRepo(`${hosp}SysMedicine/SysMedicineAdd.cshtml`);
    const svc = readRepo(`${infra}DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs`);
    for (const f of ['mzcls', 'zycls', 'djdw', 'zfbl', 'ycmc', 'ypbzdm', 'mzzybz', 'cxjje']) {
      expect(idx, f).toContain(`name: '${f}'`);
    }
    expect(idx).toContain("name: 'spm', width: 100, align: 'left', hidden: true");
    for (const f of ['spm', 'ycmc', 'mzcls', 'zycls', 'zfbl']) {
      expect(form, f).toContain(`id="${f}" name="${f}"`);
    }
    for (const f of ['djdw', 'ypbzdm', 'mzzybz', 'cxjje']) {
      expect(form, f).not.toContain(`id="${f}"`);
    }
    for (const c of ['x.spm', 'x.mzcls', 'x.zycls', 'x.djdw', 'x.zfbl', 'x.ycmc', 'x.ypbzdm', 'x.mzzybz', 'x.cxjje']) {
      expect(svc, c).toContain(c);
    }
  });

  it('FE danh-muc-thuoc: spm hideInTable, ycmc/mzcls/zycls/zfbl/cxjje form (dot-1752 ybdj alias), djdw/ypbzdm/mzzybz hideInForm', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    for (const s of [
      "{ name: 'spm', label: 'Tên thương mại', hideInTable: true }",
      "{ name: 'ycmc', label: 'Tên nhà sản xuất' }",
      "{ name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi nội trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi nội trú' }",
      "{ name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: '1', required: true, positiveInteger: 'Hệ số chuyển đổi ngoại trú phải lớn hơn 0 số nguyên!', placeholder: 'Hệ số chuyển đổi ngoại trú' }",
      "{ name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any', allowNegative: true }",
      "{ name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }",
      "{ name: 'ypbzdm', label: 'Mã đóng gói thuốc', hideInForm: true }",
      "{ name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', decimalOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }", // dot-1793 decimalOnly oninput goc ybdj
    ]) {
      expect(page).toContain(s);
    }
    expect(page).toContain(
      "name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', hideInForm: true, valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' }",
    );
    expect(page.indexOf("name: 'ypmc'")).toBeLessThan(page.indexOf("name: 'spm'"));
    expect(page.indexOf("name: 'cxjje'")).toBeLessThan(page.indexOf("{ name: 'zt', label: 'Trạng thái' }"));
    const mzzybz = {
      name: 'mzzybz',
      valueLabels: { '0': 'Chung', '1': 'Ngoại trú', '2': 'Nội trú', '': 'Khác' },
    };
    expect(cellDisplayValue(mzzybz, '1')).toBe('Ngoại trú');
    expect(cellDisplayValue(mzzybz, null)).toBe('Khác');
    // Xóa text tùy chọn gg/spm/ycmc khi sửa gửi '' tường minh qua sanitize.
    expect(isOptionalTextCleared('id1', { name: 'gg' }, '10mg', '')).toBe(true);
    expect(isOptionalTextCleared('id1', { name: 'spm' }, 'Brand', '')).toBe(true);
    expect(
      sanitizeBasePayload({ entity: { gg: '', spm: '', ycmc: 'NSX', zfxz: '1', dllb: '2', fjCode: '1003', sn: 0.05 } }),
    ).toEqual({ entity: { gg: '', spm: '', ycmc: 'NSX', zfxz: '1', dllb: '2', fjCode: '1003', sn: 0.05 } });
  });

  it('flCode/badlCode/nbdlCode không tự mở allowlist, FE 4 trang không khai field đó', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    for (const rel of [
      'src/app/danh-muc-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/quan-tri/nguoi-dung/page.tsx',
      'src/app/danh-muc-thuoc/page.tsx',
    ]) {
      const page = read(rel);
      for (const f of ['flCode', 'badlCode', 'nbdlCode']) {
        expect(page, `${rel}:${f}`).not.toContain(`name: '${f}'`);
      }
    }
  });
});
