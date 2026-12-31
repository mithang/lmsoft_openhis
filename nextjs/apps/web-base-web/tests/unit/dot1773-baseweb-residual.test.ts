import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { blurDecimalValue, digitsOnlyValue } from '@/lib/input-format';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';

/**
 * dot-1773 — định dạng ô nhập đúng handler gốc: cxjje SysChargeItem
 * digits-only oninput + lsj/pfj SysMedicine blur toFixed(4).
 * Gốc SysChargeItem/Form cxjje:
 * `oninput="value=value.replace(/[^\d]/g,'')"` — gõ 1500.5 thành
 * 15005, -5 thành 5; FE trước đây number step any nhận thập phân/
 * âm (âm bị validate chặn, thập phân gửi nguyên). Gốc
 * SysMedicineAdd lsj/pfj onblur lsjOnBlur/pfjOnBlur:
 * parseFloat(v).toFixed(4), rỗng giữ rỗng — FE trước đây giữ
 * nguyên 1.5/1.23456 khi rời ô và gửi. Nay digitsOnly/blurDecimals
 * khai đúng 3 field đó, helper thuần lib/input-format, client lọc
 * ở onChange + định dạng ở onBlur. Giá trị cũ nạp sửa không đụng
 * ô giữ nguyên như gốc. Không mở flCode/badlCode/nbdlCode/isKss/
 * kssId, không sửa base-actions, pin formFields giữ 8.
 */
describe('dot-1773 cxjje digits-only + lsj/pfj blur toFixed(4) như gốc', () => {
  it('provenance: oninput cxjje + onblur/toFixed lsj/pfj trong form gốc', () => {
    const charge = readRepo(`${hosp}SysChargeItem/Form.cshtml`);
    expect(charge).toContain(
      `<input id="cxjje" name="cxjje" type="text" class="form-control" placeholder="" oninput="value=value.replace(/[^\\d]/g,'')" />`,
    );
    const med = readRepo(`${hosp}SysMedicine/SysMedicineAdd.cshtml`);
    expect(med).toContain(
      '<input type="text" id="lsj" name="lsj" class="form-control required" onblur="lsjOnBlur();" />',
    );
    expect(med).toContain('onblur="pfjOnBlur();"');
    expect(med).toContain('resultlsj = parseFloat(resultlsj).toFixed(4);');
    expect(med).toContain('resultpfj = parseFloat(resultpfj).toFixed(4);');
    expect(med).toContain('if (resultlsj == null || resultlsj == undefined || resultlsj == "")');
    expect(med).toContain('if (resultpfj == null || resultpfj == undefined || resultpfj == "")');
  });

  it('helper digitsOnly: nguyên văn regex gốc, thập phân/âm/e bị xóa', () => {
    expect(digitsOnlyValue('1500')).toBe('1500');
    expect(digitsOnlyValue('1500.5')).toBe('15005');
    expect(digitsOnlyValue('-5')).toBe('5');
    expect(digitsOnlyValue('1e3')).toBe('13');
    expect(digitsOnlyValue('')).toBe('');
    expect(digitsOnlyValue(' 1 500 ')).toBe('1500');
    expect(digitsOnlyValue('abc')).toBe('');
  });

  it('helper blurDecimal: toFixed(4) như gốc, rỗng/không parse giữ nguyên', () => {
    expect(blurDecimalValue('1.5', 4)).toBe('1.5000');
    expect(blurDecimalValue('1.23456', 4)).toBe('1.2346');
    expect(blurDecimalValue('1500', 4)).toBe('1500.0000');
    expect(blurDecimalValue('0', 4)).toBe('0.0000');
    expect(blurDecimalValue('', 4)).toBe('');
    expect(blurDecimalValue('abc', 4)).toBe('abc');
    // Payload Number(v) sau blur đúng giá trị gốc post.
    expect(Number(blurDecimalValue('1.23456', 4))).toBe(1.2346);
  });

  it('FE: khai đúng 3 field, client wiring, pin formFields=9, blocked vắng mặt', () => {
    const charge = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(charge).toContain(
      "{ name: 'cxjje', label: 'Số tiền vượt giá trần', type: 'number', step: 'any', digitsOnly: true, valueLabels: { '0': '0.00', '': '0.00' } }",
    );
    expect(charge.match(/digitsOnly: true/g)).toHaveLength(1);
    expect(charge).not.toContain('blurDecimals');
    const med = read('src/app/danh-muc-thuoc/page.tsx');
    expect(med).toContain(
      "{ name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any' , required: true, blurDecimals: 4, displayDecimals: 4}",
    );
    expect(med).toContain(
      "{ name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', blurDecimals: 4, hideInTable: true }",
    );
    expect(med.match(/blurDecimals: 4/g)).toHaveLength(2);
    expect(med).not.toContain('digitsOnly');
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain("import { blurDecimalValue, decimalOnlyValue, digitsOnlyValue } from '@/lib/input-format';"); // dot-1808 fix-forward verify dot-1793
    expect(client).toContain('f.digitsOnly ? digitsOnlyValue(e.target.value) : f.decimalOnly ? decimalOnlyValue(e.target.value) : e.target.value'); // dot-1793 them nhanh decimalOnly
    expect(client).toContain(
      'onBlur={f.blurDecimals !== undefined ? () => updateForm({ ...form, [f.name]: blurDecimalValue(form[f.name] ?? \'\', f.blurDecimals as number) }, f.name) : undefined}',
    );
    expect(client.match(/formFields\(config\.fields\)/g)).toHaveLength(9);
    for (const name of ['flCode', 'badlCode', 'nbdlCode', 'isKss', 'kssId']) {
      expect(charge, name).not.toContain(`name: '${name}'`);
      expect(med, name).not.toContain(`name: '${name}'`);
    }
  });
});
