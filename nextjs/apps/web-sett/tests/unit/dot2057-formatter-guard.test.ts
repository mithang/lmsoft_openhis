import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2057 (verify53): đổi mật khẩu Sett chỉ retry khi message token thật;
// throw non-Error object/mảng không qua String(e) khớp giả rồi ghi lại.
describe('dot-2057 formatter guard Sett', () => {
  it('hosp-api không còn String(e) non-Error', () => {
    const s = read('src/lib/hosp-api.ts');
    expect(s).not.toContain(': String(e);');
    expect(s).toContain("typeof e === 'string' ? e : ''");
  });
});
