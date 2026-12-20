import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2050 partial-fix15: cell/pick/str không hiện/gửi thô
// '[object Object]'/'true'/'Infinity'; Timestamp envelope naive
// quy về Asia/Ho_Chi_Minh (gốc DateTime.Now bệnh viện), giữ format.
import { formatHospTimestamp } from '@/lib/hosp-api';
import { formatManageTimestamp } from '@/lib/manage-api';
describe('dot-2050 web-sett timestamp ICT', () => {
  it('instant UTC qua nửa đêm quy về ICT, invalid không NaN', () => {
    expect(formatHospTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
    expect(formatManageTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20 01:30:05');
    expect(formatHospTimestamp(new Date('x'))).not.toContain('NaN');
  });
});
