import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  dedupeRowsByTrimmedCode,
  firstNonBlank,
  scalarFormText,
  scalarNumber,
  trimmedCode,
  uniqueRowKey,
} from '@/lib/code-match';

// dot-2053 partial-fix17: trimmedCode object/mảng/bool/không hữu
// hạn không thành mã '[object Object]'/'A1'/'true'; Name/Remark/
// Score/qxs echo dòng gốc không nạp/gửi rác ghi đè.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2053 MRQC code-match scalar guard', () => {
  it('trimmedCode chỉ chuỗi trim/số hữu hạn', () => {
    expect(trimmedCode(' A1 ')).toBe('A1');
    expect(trimmedCode(7)).toBe('7');
    expect(trimmedCode(0)).toBe('0');
    for (const v of [{}, ['A1'], true, false, Infinity, NaN, null, undefined])
      expect(trimmedCode(v)).toBe('');
    expect(uniqueRowKey({}, 2)).toBe('row-2');
    expect(firstNonBlank({}, ['x'], ' MB1 ')).toBe(' MB1 ');
    expect(
      dedupeRowsByTrimmedCode([{ Code: {} }, { Code: ['1'] }, { Code: '1' }], 'Code'),
    ).toHaveLength(3);
  });

  it('scalarFormText/scalarNumber', () => {
    expect(scalarFormText(' Tên ')).toBe(' Tên ');
    expect(scalarFormText(3)).toBe('3');
    for (const v of [{}, ['x'], true, Infinity, null]) expect(scalarFormText(v)).toBe('');
    expect(scalarNumber(2.5)).toBe(2.5);
    expect(scalarNumber(' 3 ')).toBe(3);
    expect(scalarNumber('0')).toBe(0);
    for (const v of [{}, [2], true, 'abc', '', Infinity, null])
      expect(scalarNumber(v)).toBeNull();
  });

  it('ChamDiem/HangMuc/DonXin/TinNhan dùng guard (needle)', () => {
    const cham = read('src/components/ChamDiemClient.tsx');
    expect(cham).toContain('scalarFormText(r.Name)');
    expect(cham).toContain('badEcho');
    expect(cham).not.toContain('String(r.Name');
    expect(cham).not.toContain('String(t.Id)');
    const hang = read('src/components/HangMucClient.tsx');
    expect(hang).toContain('Name: scalarFormText(r.Name)');
    expect(hang).not.toContain('String(r.Name');
    expect(hang).not.toContain('String(t.Id)');
    expect(read('src/components/DonXinClient.tsx')).toContain(
      "trimmedCode(r.ApplyStatus) === '0'",
    );
    expect(read('src/components/TinNhanClient.tsx')).toContain(
      'NOTICE_STU[trimmedCode(r.NoticeStu)]',
    );
  });
});
