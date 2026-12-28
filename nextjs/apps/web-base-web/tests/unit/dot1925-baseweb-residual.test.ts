import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { cellDisplayValue } from '@/components/BaseCrudClient';
import { applyConditionalClear, isFieldVisible } from '@/lib/conditional-field';
import { editInitialValue } from '@/lib/edit-initial-value';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1925 — residual BaseWeb, stacked dot-1914 (ec4b2ee8b),
 * base V2.2 (544f734ca). Verify dot-1906 PASS;
 * dot-1914-verify-report.md xuất hiện trong lúc làm, đã đọc
 * trước commit — verdict PASS tĩnh, không fix-forward code
 * bắt buộc. Giữ nguyên
 * fix dot1366 (4 ngoại lệ required + exact 28), pin
 * formFields(config.fields) = 8, trần Int32 dot-1896, trần
 * decimal dot-1906, precision dot-1914.
 *
 * Residual so khớp đệm trắng: mọi so khớp phía sau nạp sửa đều
 * đã trim (options selector/cây qua clean() ở
 * code-selector/parent-tree/items-type-tree, guard mã lạ/cấp
 * cha/loại, submit trim mọi field không phải mật khẩu), riêng
 * giá trị nạp sửa (editInitialValue String(v) nguyên văn),
 * visibleWhen (dot-1733 so exact) và khóa tra valueLabels/zt
 * ở cellDisplayValue không trim. Mã cũ đệm trắng "13 " vì thế
 * không khớp option "13" (select trống/dự phòng trùng,
 * checkbox "1 " không tick), visibleWhen coi sfdlCode khác
 * "13" rồi applyConditionalClear xóa ssdj — trong khi submit
 * vẫn trim sfdlCode thành "13" gửi đi: sửa việc khác cũng xóa
 * thật cấp phẫu thuật (entity sfdlCode/ssdj đều string, handler
 * gốc SysChargeItem/Form `$("#sfdlCode").val() == "13"` hiện
 * ssdj + required, khác thì val("") + ẩn). Nay trim ở cả ba
 * điểm nạp/so/hiển thị; payload không đổi vì submit vốn đã
 * trim (mật khẩu createOnly không nạp từ bản ghi), khoảng
 * trắng trong lòng chuỗi và mã lạ giữ nguyên. Không bịa
 * precision cột DB, không mở flCode/badlCode/nbdlCode/isKss/
 * kssId, không đụng Application keyword/sn onkeyup/zhxz/jzlx/
 * ypcd/zt (ngữ nghĩa zt 1/0 giữ nguyên, chỉ tra nhãn đệm).
 */
const CLIENT = 'src/components/BaseCrudClient.tsx';
const SSDJ = [{ name: 'ssdj', visibleWhen: { field: 'sfdlCode', value: '13' } }];

describe('dot-1925 so khớp đệm trắng khi nạp sửa/hiển thị BaseWeb', () => {
  it('provenance gốc: sfdlCode/ssdj string + handler == "13" hiện/xóa ssdj', () => {
    const entity = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeItemEntity.cs',
    );
    expect(entity).toContain('public string sfdlCode { get; set; }');
    expect(entity).toContain('public string ssdj { get; set; }');
    const form = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/SysChargeItem/Form.cshtml',
    );
    expect(form).toContain('$("#sfdlCode").change(function () {');
    expect(form).toContain('if ($("#sfdlCode").val() == "13") {');
    expect(form).toContain('$("#ssdj").val("");');
    // FE phía sau vốn đã trim: submit + clean() của selector/cây.
    const client = read(CLIENT);
    expect(client).toContain(
      "const v = f.type === 'password' ? (form[f.name] ?? '') : (form[f.name] ?? '').trim();",
    );
    for (const lib of ['parent-tree', 'items-type-tree']) {
      // dot-2050/2054: clean guard scalar, chuỗi thật vẫn trim.
      expect(read(`src/lib/${lib}.ts`), lib).toContain('return v.trim();');
    }
    // dot-2050: code-selector clean guard scalar, chuỗi vẫn trim.
    expect(read('src/lib/code-selector.ts')).toContain('return v.trim();');
  });

  it('editInitialValue trim đệm hai đầu, giữ null/0/false/khoảng trong lòng', () => {
    expect(editInitialValue({ name: 'sfdlCode' }, '13 ')).toBe('13');
    expect(editInitialValue({ name: 'ssbz' }, ' 1')).toBe('1');
    expect(editInitialValue({ name: 'jjcl' }, ' 2 ')).toBe('2');
    expect(editInitialValue({ name: 'Name' }, '  Khoa  Nội  ')).toBe('Khoa  Nội');
    expect(editInitialValue({ name: 'Name' }, '   ')).toBe('');
    // dot-1762 giữ nguyên: null rỗng (zt '1'), 0/false thật không mất.
    expect(editInitialValue({ name: 'jjcl' }, null)).toBe('');
    expect(editInitialValue({ name: 'zt' }, null)).toBe('1');
    expect(editInitialValue({ name: 'dwjls' }, 0)).toBe('0');
    expect(editInitialValue({ name: 'mxb', type: 'checkbox' }, false)).toBe('false'); // dot-2054
    expect(editInitialValue({ name: 'sfbz' }, '0')).toBe('0');
  });

  it('visibleWhen: sfdlCode đệm "13 " giữ ssdj, khác hẳn vẫn ẩn + xóa', () => {
    expect(isFieldVisible(SSDJ[0], { sfdlCode: '13' })).toBe(true);
    expect(isFieldVisible(SSDJ[0], { sfdlCode: '13 ' })).toBe(true);
    expect(isFieldVisible(SSDJ[0], { sfdlCode: ' 13' })).toBe(true);
    expect(isFieldVisible(SSDJ[0], { sfdlCode: '14' })).toBe(false);
    expect(isFieldVisible(SSDJ[0], { sfdlCode: '1 3' })).toBe(false);
    expect(isFieldVisible(SSDJ[0], {})).toBe(false);
    expect(isFieldVisible({}, {})).toBe(true); // không khai visibleWhen luôn hiện
    // Nạp sửa đệm trắng không còn xóa cấp phẫu thuật thật.
    const init = {
      sfdlCode: editInitialValue({ name: 'sfdlCode' }, '13 '),
      ssdj: editInitialValue({ name: 'ssdj' }, '2'),
    };
    expect(applyConditionalClear(SSDJ, init)).toEqual({ sfdlCode: '13', ssdj: '2' });
    expect(
      applyConditionalClear(SSDJ, { sfdlCode: '14', ssdj: '2' }),
    ).toEqual({ sfdlCode: '14', ssdj: '' });
  });

  it('cellDisplayValue tra nhãn sau trim, mã lạ/rỗng giữ hành vi cũ', () => {
    const isSynch = {
      name: 'isSynch',
      valueLabels: { '0': 'Chưa đồng bộ', '1': 'Đã đồng bộ', '': 'Khác' },
    };
    expect(cellDisplayValue(isSynch, '1 ')).toBe('Đã đồng bộ');
    expect(cellDisplayValue(isSynch, ' 0')).toBe('Chưa đồng bộ');
    expect(cellDisplayValue(isSynch, '   ')).toBe('Khác');
    expect(cellDisplayValue(isSynch, null)).toBe('Khác');
    expect(cellDisplayValue(isSynch, '3')).toBe('3');
    const locked = { name: 'Locked', valueLabels: { true: 'Đã khóa' } };
    expect(cellDisplayValue(locked, true)).toBe('Đã khóa');
    expect(cellDisplayValue(locked, null)).toBe('—');
    expect(cellDisplayValue({ name: 'zt' }, '1 ')).toBe('Đang dùng (1)');
    expect(cellDisplayValue({ name: 'zt' }, ' 0')).toBe('Ngừng dùng (0)');
    expect(cellDisplayValue({ name: 'zt' }, '9')).toBe('9');
    expect(cellDisplayValue({ name: 'ypmc' }, 'Paracetamol')).toBe('Paracetamol');
  });

  it('giữ dot1366 exact 28 + 4 ngoại lệ, pin 8, trần/precision cũ, blocked vắng', () => {
    const t = read('tests/unit/dot1366-baseweb-issynch-locked.test.ts');
    for (const key of [
      'danh-muc-thu-phi/page.tsx:mzzybz',
      'danh-muc-thu-phi/page.tsx:ssdj',
      'danh-muc-thu-phi/page.tsx:ybbz',
      'danh-muc-thuoc/page.tsx:ybbz',
    ]) {
      expect(t.split(`'${key}'`).length - 1, key).toBe(2);
    }
    const client = read(CLIENT);
    expect(client.split('formFields(config.fields)').length - 1).toBe(8);
    expect(client).toContain('Number(v) > 2147483647');
    expect(client).toContain(
      'Math.abs(Number(v)) >= DECIMAL_MAX_NUMBER',
    );
    expect(client).toContain('isDecimalPrecisionLost(v)');
    for (const banned of [
      "{ name: 'flCode'",
      "{ name: 'badlCode'",
      "{ name: 'nbdlCode'",
      "{ name: 'isKss'",
      "{ name: 'kssId'",
    ]) {
      expect(client).not.toContain(banned);
    }
  });
});
