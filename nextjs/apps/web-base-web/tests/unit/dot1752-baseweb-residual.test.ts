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
import { optionalNumberClearValue } from '@/lib/optional-number-clear';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1752 — cxjje SysMedicine vào form (alias ybdj gốc) + fix-forward
 * count-pin dot1343 theo verify dot-1745.
 * Form gốc SysMedicineAdd có ô "Giá trần BHYT" id/name=ybdj (oninput
 * chỉ giữ [0-9.]), nạp sửa `$("#ybdj").val(data.cxjje)`; grid gốc cột
 * cxjje formatter 0/null -> "0.00". Nhưng SysMedicineVO không có ybdj,
 * chỉ `decimal? cxjje`, và SubmitMedicine ghi modelyp.cxjje =
 * model.cxjje — gốc post ybdj không bind được nên sửa ở gốc làm mất
 * cxjje, còn FE trước đây khai cxjje hideInForm (chỉ cột) nên không
 * sửa được giá trần. Nay field cxjje number step any ở cả form+cột:
 * payload cxjje bind đúng VO, xóa rỗng khi sửa gửi null tường minh
 * (optional-number-clear dot-1644 + BFF sanitize giữ null, không sửa
 * base-actions). Không mở flCode/badlCode/nbdlCode/isKss/kssId.
 */
describe('dot-1752 cxjje SysMedicine form+cột như ybdj/cxjje gốc', () => {
  it('provenance: form ybdj nạp data.cxjje, grid cxjje 0.00, VO/DMN chỉ cxjje', () => {
    const form = readRepo(`${hosp}SysMedicine/SysMedicineAdd.cshtml`);
    expect(form).toContain('Giá trần BHYT:');
    expect(form).toContain(
      `<input type="text" id="ybdj" name="ybdj" class="form-control" oninput="value=value.replace(/[^0-9.]/g,'')" />`,
    );
    expect(form).toContain('$("#ybdj").val(data.cxjje);');
    expect(form).not.toContain('id="cxjje"');
    const idx = readRepo(`${hosp}SysMedicine/Index.cshtml`);
    expect(idx).toContain("label: 'Giá trần BHYT', name: 'cxjje'");
    expect(idx).toContain('if (cxjje == 0 || cxjje == null)');
    expect(idx).toContain('return "0.00";');
    const vo = readRepo(`${infra}Domain/ValueObjects/SysMedicineVO.cs`);
    expect(vo).toContain('public decimal ?cxjje { get; set; }');
    expect(vo).not.toContain('ybdj');
    const dmn = readRepo(
      `${infra}DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs`,
    );
    expect(dmn).toContain('modelyp.cxjje = model.cxjje;');
  });

  it('FE: cxjje number step any không hide, không field ybdj/blocked, vào form+cột', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    expect(page).toContain(
      "{ name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', decimalOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }", // dot-1793 decimalOnly oninput goc ybdj
    );
    for (const blocked of ['ybdj', 'flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(page, blocked).not.toContain(`name: '${blocked}'`);
    }
    const field = {
      name: 'cxjje',
      label: 'Giá trần BHYT',
      type: 'number' as const,
      step: 'any',
      valueLabels: { '0': '0.00', '': '0.00' },
    };
    expect(formFields([field]).map((f) => f.name)).toEqual(['cxjje']);
    expect(tableFields([field]).map((f) => f.name)).toEqual(['cxjje']);
    expect(cellDisplayValue(field, 0)).toBe('0.00');
    expect(cellDisplayValue(field, null)).toBe('0.00');
    expect(cellDisplayValue(field, 1500)).toBe('1500');
  });

  it('payload/clear: số không âm qua client, xóa khi sửa gửi null, tạo mới rỗng vắng mặt', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain("const value = f.type === 'number' ? Number(v) : v;");
    expect(client).toContain('phải là số không âm');
    const field = { name: 'cxjje', type: 'number' };
    expect(optionalNumberClearValue('7', field, '1500', '')).toBeNull();
    expect(optionalNumberClearValue('', field, '', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', field, '', '')).toBeUndefined();
    expect(optionalNumberClearValue('7', field, '1500', '2000')).toBeUndefined();
    // BFF sanitize giữ null cxjje trong entity (dot-1644, không sửa file này).
    expect(read('src/lib/base-actions.ts')).toContain("'px', 'cxjje', 'dwjls'");
  });

  it('fix-forward verify dot-1745: pin formFields(config.fields) = 8 ở dot1343', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(8);
    const pin = read('tests/unit/dot1343-baseweb-hide-flags.test.ts');
    expect(pin).toContain(
      'expect(client.match(/formFields\\(config\\.fields\\)/g)).toHaveLength(8);',
    );
    for (const place of [
      'openAdd',
      'openEdit',
      'precheck positiveInteger dot-1745',
      'optional-text-clear dot-1571',
      'optional-number-clear dot-1644',
    ]) {
      expect(pin, place).toContain(place);
    }
  });
});
