import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { decimalOnlyValue } from '@/lib/input-format';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1793 — oninput [^0-9.] gốc SysMedicineAdd cho ybdj
 * (=cxjje thuốc, nạp data.cxjje)/dcxl/mbxl (verify dot-1773 chỉ
 * ra): gõ/dán chỉ giữ chữ số + dấu chấm (1e3 → 13, -5 → 5,
 * 1,5 → 15); FE trước đây number step any nhận 1e3=1000, âm bị
 * validate chặn thay vì xóa dấu. Nay decimalOnly khai đúng
 * 3 field đó, helper thuần lib/input-format, client lọc ở
 * onChange sau digitsOnly. Giá trị cũ nạp sửa không đụng ô giữ
 * nguyên như gốc. Kèm fix-forward: exact dot1626/dot1635 của
 * dot-1773 để dấu phẩy trong comment làm 2 file test không
 * parse được — đưa phẩy ra trước comment, không đổi assert.
 * Không mở flCode/badlCode/nbdlCode/isKss/kssId, không sửa
 * base-actions, pin formFields giữ 8.
 */
describe('dot-1793 cxjje/dcxl/mbxl thuốc decimal-only oninput như gốc', () => {
  it('provenance: oninput [^0-9.] ybdj/dcxl/mbxl + ybdj nạp data.cxjje trong form gốc', () => {
    const med = readRepo(`${hosp}SysMedicine/SysMedicineAdd.cshtml`);
    expect(med).toContain(
      `<input type="text" id="ybdj" name="ybdj" class="form-control" oninput="value=value.replace(/[^0-9.]/g,'')" />`,
    );
    expect(med).toContain(
      `<input type="text" id="dcxl" name="dcxl" class="form-control" oninput="value=value.replace(/[^0-9.]/g,'')" />`,
    );
    expect(med).toContain(
      `<input type="text" id="mbxl" name="mbxl" class="form-control" oninput="value=value.replace(/[^0-9.]/g,'')" />`,
    );
    expect(med).toContain('$("#ybdj").val(data.cxjje);');
  });

  it('helper decimalOnly: nguyên văn regex gốc, giữ chấm thập phân', () => {
    expect(decimalOnlyValue('1500.5')).toBe('1500.5');
    expect(decimalOnlyValue('1e3')).toBe('13');
    expect(decimalOnlyValue('-5')).toBe('5');
    expect(decimalOnlyValue('1,5')).toBe('15');
    expect(decimalOnlyValue('')).toBe('');
    expect(decimalOnlyValue('abc')).toBe('');
    expect(decimalOnlyValue('1.2.3')).toBe('1.2.3');
  });

  it('FE khai đúng 3 field + wiring + pin 8 + blocked vắng mặt', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    expect(page).toContain(
      "{ name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', decimalOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }",
    );
    expect(page).toContain(
      "{ name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }",
    );
    expect(page).toContain(
      "{ name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', decimalOnly: true, hideInTable: true }",
    );
    expect(page.match(/decimalOnly: true/g)).toHaveLength(3);
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('decimalOnly?: boolean;');
    expect(client).toContain(
      'f.digitsOnly ? digitsOnlyValue(e.target.value) : f.decimalOnly ? decimalOnlyValue(e.target.value) : e.target.value',
    );
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(8);
    expect(page).not.toMatch(/name: '(flCode|badlCode|nbdlCode|isKss|kssId)'/);
  });

  it('fix-forward dot-1773: phẩy exact dot1626/dot1635 nằm ngoài comment', () => {
    const t1626 = read('tests/unit/dot1626-baseweb-residual.test.ts');
    expect(t1626).toContain('digitsOnly: true, valueLabels: { \'0\': \'0.00\', \'\': \'0.00\' } }", // dot-1773');
    const t1635 = read('tests/unit/dot1635-baseweb-residual.test.ts');
    expect(t1635).toContain('blurDecimals: 4, hideInTable: true }", // dot-1773');
    expect(t1635).not.toMatch(/\/\/ dot-17\d\d [^\n]*,\s*$/m);
    expect(t1626).not.toMatch(/\/\/ dot-17\d\d [^\n]*,\s*$/m);
  });
});
