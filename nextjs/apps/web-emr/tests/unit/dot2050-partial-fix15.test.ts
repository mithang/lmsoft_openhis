import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2050 partial-fix15: cell/pick/str không hiện/gửi thô
// '[object Object]'/'true'/'Infinity'; Timestamp envelope naive
// quy về Asia/Ho_Chi_Minh (gốc DateTime.Now bệnh viện), giữ format.

import { formatEmrTimestamp, identityFromOperator } from '@/lib/emr-api';
import { formatManageTimestamp } from '@/lib/manage-api';
import { fieldText, rowKeyValue } from '@/lib/emr-ui-helpers';
describe('dot-2050 EMR', () => {
  it('timestamp ICT + invalid không NaN', () => {
    expect(formatEmrTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
    expect(formatManageTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20 01:30:05');
    expect(formatEmrTimestamp(new Date('x'))).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });
  it('identity object -> rỗng, chuỗi trim như cũ', () => {
    const id = identityFromOperator({ userCode: { x: 1 }, userName: ' A ' } as never);
    expect(id.userCode).toBe('');
    expect(id.userName).toBe('A');
  });
  it('fieldText/rowKeyValue object -> rỗng, scalar giữ', () => {
    expect(fieldText({ Id: { x: 1 } }, ['Id'])).toBe('');
    expect(rowKeyValue({ Id: [1] })).toBe('');
    expect(rowKeyValue({ Id: 42 })).toBe('42');
    expect(fieldText({ bllx: true }, ['bllx'])).toBe('true');
  });
  it('SysConfig pick guard + form không điền dòng non-scalar', () => {
    const s = read('src/components/SysConfigClient.tsx');
    expect(s).toContain('configRowFillable(row)');
    expect(s).toContain('không điền vào form để tránh ghi đè');
    expect(s).not.toContain("v === null || v === undefined ? '' : String(v)");
  });
});
