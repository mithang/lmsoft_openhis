import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isHerpTokenInvalidError } from '@/lib/herp-api';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2057 (verify53): HerpViews fmt payload giữ chuỗi/số hữu hạn nguyên
// văn (dot-2041) nhưng bool/object/mảng/Infinity -> '—' như null, không
// gửi JSON/Có-Không/Infinity làm param; token-invalid chỉ message thật.
describe('dot-2057 formatter guard Herp', () => {
  it('fmt guard rác nhưng giữ nguyên văn payload thật', () => {
    const s = read('src/components/HerpViews.tsx');
    expect(s).not.toContain('JSON.stringify(v)');
    expect(s).toContain("typeof v === 'boolean' || typeof v === 'object') return '—'");
    expect(s).toContain('const s = String(v);');
    expect(s).not.toContain('slice(0, 80)');
  });
  it('isHerpTokenInvalidError non-Error object/mảng/bool không khớp giả', () => {
    expect(isHerpTokenInvalidError(new Error('Token không hợp lệ'))).toBe(true);
    expect(isHerpTokenInvalidError('token expired')).toBe(true);
    expect(isHerpTokenInvalidError(['token', 'expired'])).toBe(false);
    expect(isHerpTokenInvalidError({ toString: () => 'token expired' })).toBe(false);
    expect(isHerpTokenInvalidError(true)).toBe(false);
    expect(isHerpTokenInvalidError(null)).toBe(false);
  });
});
