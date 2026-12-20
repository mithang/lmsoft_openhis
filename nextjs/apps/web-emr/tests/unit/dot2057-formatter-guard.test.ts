import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isEmrTokenInvalidError } from '@/lib/emr-api';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2057 (verify53): SsoAdminGrids text() hết JSON object; token-invalid
// chỉ xét Error/chuỗi thật, throw object/mảng không khớp giả để retry.
describe('dot-2057 formatter guard EMR', () => {
  it('SsoAdminGrids text guard bool/object/Infinity -> —', () => {
    const s = read('src/components/SsoAdminGrids.tsx');
    expect(s).not.toContain('JSON.stringify(v)');
    expect(s).toContain("typeof v === 'boolean' || typeof v === 'object') return '—'");
  });
  it('isEmrTokenInvalidError non-Error object/mảng/bool không khớp giả', () => {
    expect(isEmrTokenInvalidError(new Error('Token không hợp lệ'))).toBe(true);
    expect(isEmrTokenInvalidError('token expired')).toBe(true);
    expect(isEmrTokenInvalidError(['token', 'expired'])).toBe(false);
    expect(isEmrTokenInvalidError({ toString: () => 'token expired' })).toBe(false);
    expect(isEmrTokenInvalidError(true)).toBe(false);
    expect(isEmrTokenInvalidError(null)).toBe(false);
  });
});
