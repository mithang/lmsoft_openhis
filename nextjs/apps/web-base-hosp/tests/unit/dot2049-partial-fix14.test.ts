import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
describe('dot-2049 partial-fix14 Base HOSP', () => {
  it('Users/UserDetail/Staff text() có guard kiểu', () => {
    for (const f of [
      'src/app/to-chuc/nguoi-dung/UsersClient.tsx',
      'src/app/to-chuc/nguoi-dung/[account]/UserDetailClient.tsx',
      'src/app/to-chuc/nhan-vien/StaffClient.tsx',
    ]) {
      const s = read(f);
      expect(s).toContain("typeof v === 'boolean'");
      expect(s).toContain('Number.isFinite(v)');
    }
  });
});
