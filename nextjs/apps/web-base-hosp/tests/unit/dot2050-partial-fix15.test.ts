import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2050 partial-fix15: cell/pick/str không hiện/gửi thô
// '[object Object]'/'true'/'Infinity'; Timestamp envelope naive
// quy về Asia/Ho_Chi_Minh (gốc DateTime.Now bệnh viện), giữ format.

import { formatBaseTimestamp, identityFromOperator } from '@/lib/base-api';
import { formatHospTimestamp } from '@/lib/hosp-api';
import { formatManageTimestamp } from '@/lib/manage-api';
describe('dot-2050 Base HOSP', () => {
  it('timestamp ICT qua nửa đêm + invalid không NaN', () => {
    expect(formatBaseTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
    expect(formatHospTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20T01:30:05');
    expect(formatManageTimestamp(new Date('2026-12-19T18:30:05Z'))).toBe('2026-12-20 01:30:05');
    expect(formatBaseTimestamp(new Date('x'))).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  });
  it('identity object/bool -> rỗng, số hữu hạn giữ', () => {
    const id = identityFromOperator({ userCode: { x: 1 }, userName: true } as never);
    expect(id).toEqual({ userCode: '', userName: '' });
    expect(identityFromOperator({ userCode: 123, userName: ' A ' } as never))
      .toEqual({ userCode: '123', userName: 'A' }); // dot-2822: trim như backend
  });
  it('cell/displayText có guard kiểu', () => {
    for (const f of ['src/components/DutyDoctors.tsx','src/components/SupplierDetail.tsx',
      'src/components/SupplierSearch.tsx','src/components/WardBedClient.tsx']) {
      const s = read(f);
      expect(s).toContain("typeof v === 'boolean'");
      expect(s).toContain('Number.isFinite(v)');
      expect(s).not.toContain('String(v).trim()');
    }
  });
});
