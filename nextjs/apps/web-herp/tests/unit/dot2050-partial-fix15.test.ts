import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2050 partial-fix15: cell/pick/str không hiện/gửi thô
// '[object Object]'/'true'/'Infinity'; Timestamp envelope naive
// quy về Asia/Ho_Chi_Minh (gốc DateTime.Now bệnh viện), giữ format.

import { formatHerpTimestamp, identityFromOperator } from '@/lib/herp-api';
describe('dot-2050 Herp', () => {
  it('timestamp Herp đã ICT từ dot-1693 giữ nguyên', () => {
    expect(formatHerpTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
  });
  it('identity object -> rỗng', () => {
    expect(identityFromOperator({ userCode: { x: 1 } } as never).userCode).toBe('');
  });
  it('pick guard form + ChungTu str guard', () => {
    const s = read('src/components/HerpSystemViews.tsx');
    expect(s).toContain('configRowFillable(row)');
    expect(s).not.toContain("v === null || v === undefined ? '' : String(v)");
    const c = read('src/components/ChungTuForm.tsx');
    expect(c).toContain("if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';");
    expect(c).not.toContain('v == null ? \'\' : String(v)');
  });
});
