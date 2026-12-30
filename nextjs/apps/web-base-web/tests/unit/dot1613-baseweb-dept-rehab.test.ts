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

/**
 * dot-1613 — residual chắc chắn Department + Rehab (sau dot-1604):
 * - Department grid HOSP có ybksbm (Mã khoa quốc gia) + UploadYB/
 *   RevokeYB (formatter 1=Đã, 0/khác=Chưa); form có ybksbm text tùy
 *   chọn (dot-1829: select codeSelector Occupation đúng floating
 *   selector gốc) + checkbox yjbz (Cờ kỹ thuật y tế, entity bool) / zxks (Khoa
 *   thực hiện) / zlks (Khoa chẩn trị, entity string, controller gốc
 *   "true"->"1" còn lại "0"). SELECT list dept.* + gjksmc nạp đủ,
 *   GetFormJson FindEntity trả giá trị thật. FE khoa trước đây thiếu
 *   cả 6 field. Checkbox FE gửi '1'/'0': zxks/zlks qua ApplyFlag sẵn,
 *   yjbz bool phải NormalizeBoolFlag trước Ent (Newtonsoft không parse
 *   "1"/"0" vào bool). UploadYB/RevokeYB chỉ ở grid (form không có)
 *   nên hideInForm; 3 checkbox chỉ ở form nên hideInTable; null
 *   Upload/Revoke hiện Chưa… như nhánh else formatter gốc qua
 *   valueLabels[''].
 * - RehabChargeItem grid+form HOSP có CollectionMethod (select
 *   required EnumCollectionMethod Service=1 Số lần dịch vụ, Time=2
 *   Thời lượng; formatter grid legacy 0=Thời lượng) + px; RehabCharge-
 *   Classification grid+form có px. Entity/list (sfxm.* / IQueryable)
 *   /form entity nạp đủ. FE phuc-hoi trước đây thiếu cả hai.
 * flCode/badlCode/nbdlCode không tự mở allowlist.
 */
describe('dot-1613 BaseWeb Department ybksbm/UploadYB/RevokeYB/yjbz/zxks/zlks', () => {
  it('gốc: grid + form + entity + SELECT dept.* + API FindEntity/ApplyFlag', () => {
    const idx = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Department/Index.cshtml',
    );
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Department/Form.cshtml',
    );
    const ent = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysDepartmentEntity.cs',
    );
    const list = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysOrganizeDmnService.cs',
    );
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(idx).toContain('name: "ybksbm"');
    expect(idx).toContain("name: 'UploadYB'");
    expect(idx).toContain("name: 'RevokeYB'");
    expect(idx).toContain('return "Đã tải lên"');
    expect(idx).toContain('return "Chưa tải lên"');
    expect(idx).toContain('return "Đã thu hồi"');
    expect(idx).toContain('return "Chưa thu hồi"');
    for (const f of ['ybksbm', 'yjbz', 'zxks', 'zlks']) {
      expect(form, f).toContain(`id="${f}" name="${f}"`);
    }
    expect(form).toContain('Cờ kỹ thuật y tế');
    expect(form).toContain('Khoa thực hiện');
    expect(form).toContain('Khoa chẩn trị');
    expect(ent).toContain('public bool yjbz { get; set; }');
    expect(ent).toContain('public string zxks { get; set; }');
    expect(ent).toContain('public string ybksbm { get; set; }');
    expect(ent).toContain('public string zlks { get; set; }');
    expect(ent).toContain('public int? UploadYB { get; set; }');
    expect(ent).toContain('public int? RevokeYB { get; set; }');
    expect(list).toContain('dept.*');
    expect(api).toContain('Department_GetFormJson');
    expect(api).toContain('ApplyFlag(entity, r, "zxks", isEdit, "0")');
    expect(api).toContain('ApplyFlag(entity, r, "zlks", isEdit, "0")');
  });

  it('FE khoa: đủ 6 field đúng thứ tự grid/form, hideInForm/hideInTable đúng vai', () => {
    const page = read('src/app/du-lieu-co-ban/khoa/page.tsx');
    // dot-1829: ybksbm text tự do -> select codeSelector Occupation
    // đúng floating selector gốc Department/Form (xem dot1829 test).
    expect(page).toContain(
      "{ name: 'ybksbm', label: 'Mã khoa quốc gia', type: 'select', codeSelector: { action: 'ItemsData_GetSelectJson', params: { code: 'Occupation' }, valueFields: ['id'], labelFields: ['text'] } }",
    );
    expect(page).toContain(
      "{ name: 'UploadYB', label: 'Tải lên BHYT', hideInForm: true, valueLabels: { '1': 'Đã tải lên', '0': 'Chưa tải lên', '': 'Chưa tải lên' } }",
    );
    expect(page).toContain(
      "{ name: 'RevokeYB', label: 'Thu hồi khỏi BHYT', hideInForm: true, valueLabels: { '1': 'Đã thu hồi', '0': 'Chưa thu hồi', '': 'Chưa thu hồi' } }",
    );
    expect(page).toContain(
      "{ name: 'yjbz', label: 'Cờ kỹ thuật y tế', type: 'checkbox', hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'zxks', label: 'Khoa thực hiện', type: 'checkbox', hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'zlks', label: 'Khoa chẩn trị', type: 'checkbox', hideInTable: true }",
    );
    const order = ['gjksmc', 'ybksbm', 'UploadYB', 'RevokeYB', 'yjbz', 'zxks', 'zlks'];
    for (let i = 1; i < order.length; i++) {
      expect(page.indexOf(`name: '${order[i - 1]}'`)).toBeLessThan(
        page.indexOf(`name: '${order[i]}'`),
      );
    }
    expect(page.indexOf("name: 'zlks'")).toBeLessThan(page.indexOf("name: 'zt'"));
    // Helper: cột có ybksbm/Upload/Revoke, không 3 checkbox; form ngược lại.
    const fields = [
      { name: 'ybksbm', label: 'Mã khoa quốc gia' },
      { name: 'UploadYB', label: 'Tải lên BHYT', hideInForm: true },
      { name: 'RevokeYB', label: 'Thu hồi khỏi BHYT', hideInForm: true },
      { name: 'yjbz', label: 'Cờ kỹ thuật y tế', type: 'checkbox' as const, hideInTable: true },
      { name: 'zxks', label: 'Khoa thực hiện', type: 'checkbox' as const, hideInTable: true },
      { name: 'zlks', label: 'Khoa chẩn trị', type: 'checkbox' as const, hideInTable: true },
    ];
    expect(tableFields(fields).map((f) => f.name)).toEqual(['ybksbm', 'UploadYB', 'RevokeYB']);
    expect(formFields(fields).map((f) => f.name)).toEqual(['ybksbm', 'yjbz', 'zxks', 'zlks']);
  });

  it('cellDisplayValue: Upload/Revoke 1/0/null như formatter gốc; field không khai "" giữ —', () => {
    const upload = {
      name: 'UploadYB',
      valueLabels: { '1': 'Đã tải lên', '0': 'Chưa tải lên', '': 'Chưa tải lên' },
    };
    const revoke = {
      name: 'RevokeYB',
      valueLabels: { '1': 'Đã thu hồi', '0': 'Chưa thu hồi', '': 'Chưa thu hồi' },
    };
    expect(cellDisplayValue(upload, 1)).toBe('Đã tải lên');
    expect(cellDisplayValue(upload, 0)).toBe('Chưa tải lên');
    expect(cellDisplayValue(upload, null)).toBe('Chưa tải lên');
    expect(cellDisplayValue(upload, undefined)).toBe('Chưa tải lên');
    expect(cellDisplayValue(revoke, 1)).toBe('Đã thu hồi');
    expect(cellDisplayValue(revoke, null)).toBe('Chưa thu hồi');
    expect(cellDisplayValue({ name: 'Locked', valueLabels: { true: 'Đã khóa' } }, null)).toBe('—');
    expect(cellDisplayValue({ name: 'x' }, null)).toBe('—');
  });

  it('backend NormalizeBoolFlag yjbz trước Ent; sanitize giữ ybksbm null xóa thật + checkbox 1/0', () => {
    const base = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
    );
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs',
    );
    expect(base).toContain('protected static void NormalizeBoolFlag(BaseRequest req, string field)');
    expect(base).toContain('prop.Value = new JValue(on);');
    expect(api).toContain('NormalizeBoolFlag(r, "yjbz");');
    expect(api.indexOf('NormalizeBoolFlag(r, "yjbz");')).toBeLessThan(
      api.indexOf('Ent<SysDepartmentEntity>(r, old)'),
    );
    // dot-1829: ybksbm nay là select codeSelector nên xóa khi sửa
    // đi đường null tường minh (isCodeSelectorCleared, khóa ở
    // dot1829 test), không còn optional-text-clear '' như text cũ;
    // dot-1842 fix-forward: 'ybksbm' vào allowlist null-clear
    // base-actions nên sanitize giữ null tới backend.
    expect(
      isOptionalTextCleared('id1', { name: 'ybksbm', type: 'select' }, 'K01', ''),
    ).toBe(false);
    expect(
      sanitizeBasePayload({
        entity: { ybksbm: null, yjbz: '1', zxks: '0', zlks: '1', UploadYB: 1 },
      }),
    ).toEqual({ entity: { ybksbm: null, yjbz: '1', zxks: '0', zlks: '1', UploadYB: 1 } });
  });
});

describe('dot-1613 BaseWeb Rehab CollectionMethod + px', () => {
  it('gốc: grid/form CollectionMethod required + px hai trang, enum 1/2, entity int? px', () => {
    const idx = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/RehabChargeItem/Index.cshtml',
    );
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/RehabChargeItem/Form.cshtml',
    );
    const clsIdx = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/RehabChargeClassification/Index.cshtml',
    );
    const clsForm = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/RehabChargeClassification/Form.cshtml',
    );
    const enumDb = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs',
    );
    const entItem = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Rehabilitation/RehabChargeItemEntity.cs',
    );
    const entCls = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Rehabilitation/RehabChargeClassificationEntity.cs',
    );
    expect(idx).toContain('name: "CollectionMethod"');
    expect(idx).toContain("name: 'px'");
    expect(form).toContain('@Html.DropDownList("CollectionMethod"');
    expect(form).toContain('id="px" name="px"');
    expect(clsIdx).toContain("name: 'px'");
    expect(clsForm).toContain('id="px" name="px"');
    expect(enumDb).toContain('Service = 1');
    expect(enumDb).toContain('[Description("Số lần dịch vụ")]');
    expect(enumDb).toContain('[Description("Thời lượng")]');
    expect(entItem).toContain('public int CollectionMethod { get; set; }');
    expect(entItem).toContain('public int? px { get; set; }');
    expect(entCls).toContain('public int? px { get; set; }');
  });

  it('FE phuc-hoi: CollectionMethod select required 1/2 (+ nhãn legacy 0), px number trước zt', () => {
    const khoan = read('src/app/phuc-hoi/khoan-thu/page.tsx');
    const phanLoai = read('src/app/phuc-hoi/phan-loai-phi/page.tsx');
    expect(khoan).toContain(
      // Vòng 17 S5: thêm lựa chọn 0 "Thời lượng (mặc định cũ)" để
      // biểu mẫu sửa bản ghi cũ CollectionMethod=0 hiện đúng giá trị
      // thật thay vì placeholder (xem docs/round17-s5-workflow.md).
      "{ name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }, { value: '0', label: 'Thời lượng (mặc định cũ)' }], valueLabels: { '1': 'Số lần dịch vụ', '2': 'Thời lượng', '0': 'Thời lượng' } }",
    );
    expect(khoan).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }");
    expect(phanLoai).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }");
    expect(khoan.indexOf("name: 'CollectionMethod'")).toBeLessThan(
      khoan.indexOf("name: 'sfflCode'"),
    );
    expect(khoan.indexOf("name: 'px'")).toBeLessThan(khoan.indexOf("name: 'zt'"));
    expect(phanLoai.indexOf("name: 'px'")).toBeLessThan(phanLoai.indexOf("name: 'zt'"));
    const cm = {
      name: 'CollectionMethod',
      valueLabels: { '1': 'Số lần dịch vụ', '2': 'Thời lượng', '0': 'Thời lượng' },
    };
    expect(cellDisplayValue(cm, 1)).toBe('Số lần dịch vụ');
    expect(cellDisplayValue(cm, 2)).toBe('Thời lượng');
    expect(cellDisplayValue(cm, 0)).toBe('Thời lượng');
  });

  it('flCode/badlCode/nbdlCode không tự mở allowlist', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
  });
});
