import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isBaseTokenInvalidError } from '@/lib/base-api';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2058 (verify54): throw non-Error không qua String(e) khớp giả
// 'token invalid' rồi retry ghi (mẫu dot-2057 Sett/Herp/EMR).
describe('dot-2058 partial fix19 token guard', () => {
  it('chỉ Error.message/chuỗi thật mới xét token-invalid', () => {
    expect(isBaseTokenInvalidError(new Error('Token không hợp lệ'))).toBe(true);
    expect(isBaseTokenInvalidError('Token đã hết hạn')).toBe(true);
    expect(isBaseTokenInvalidError(['token', 'invalid'])).toBe(false);
    expect(isBaseTokenInvalidError({ toString: () => 'token invalid' })).toBe(false);
    expect(isBaseTokenInvalidError(true)).toBe(false);
    expect(isBaseTokenInvalidError(null)).toBe(false);
    expect(isBaseTokenInvalidError(new Error('Mã danh mục đã tồn tại'))).toBe(false);
  });
  it('base-api không còn String(e ?? "")', () => {
    expect(read('src/lib/base-api.ts')).not.toContain("String(e ?? '')");
  });
});
