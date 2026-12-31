import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2050 partial-fix15: cell/pick/str không hiện/gửi thô
// '[object Object]'/'true'/'Infinity'; Timestamp envelope naive
// quy về Asia/Ho_Chi_Minh (gốc DateTime.Now bệnh viện), giữ format.

import { formatBaseTimestamp, identityFromOperator } from '@/lib/base-api';
import { formatManageTimestamp } from '@/lib/manage-api';
import { parseCodeSelectorOptions } from '@/lib/code-selector';
import { editInitialValue } from '@/lib/edit-initial-value';
describe('dot-2050 Base Web', () => {
  it('timestamp ICT + invalid không NaN', () => {
    expect(formatBaseTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
    expect(formatManageTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20 01:30:05');
    expect(formatManageTimestamp(null as never)).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });
  it('identity/code-selector/edit-initial guard object', () => {
    expect(identityFromOperator({ userCode: [], userName: Infinity } as never))
      .toEqual({ userCode: '', userName: '' });
    const opts = parseCodeSelectorOptions(
      [{ code: ' A ', name: 'Tên A' }],
      { valueFields: ['code'], labelFields: ['name'] });
    expect(opts.map((o) => o.value)).toEqual(['A']);
    // Vòng 51 S4: mã/tên object không còn bỏ dòng lặng mà ném lỗi rõ.
    for (const bad of [[{ code: { x: 1 }, name: 'X' }], [{ code: 5, name: { y: 2 } }]]) {
      expect(() =>
        parseCodeSelectorOptions(bad, { valueFields: ['code'], labelFields: ['name'] }),
      ).toThrow('Dữ liệu danh sách chọn mã không hợp lệ');
    }
    expect(editInitialValue({ name: 'x' }, { a: 1 })).toBe('');
    expect(editInitialValue({ name: 'x' }, Infinity)).toBe('');
    expect(editInitialValue({ name: 'x', type: 'checkbox' }, false)).toBe('false'); // dot-2054: bool field thường -> ''
    expect(editInitialValue({ name: 'zt' }, null)).toBe('1');
    expect(editInitialValue({ name: 'x' }, ' 13 ')).toBe('13');
  });
  it('cellText/mzzybzLabel có guard kiểu', () => {
    expect(read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx')).toContain("typeof v === 'boolean'");
    for (const f of ['src/components/ChargeFeeBrowse.tsx','src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx'])
      expect(read(f)).toContain('dot-2050: mã object/bool');
  });
});
