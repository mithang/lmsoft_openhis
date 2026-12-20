import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
describe('dot-2049 partial-fix14 PDS', () => {
  it('UserDetail text() có guard kiểu như UsersClient dot-2029', () => {
    const s = read('src/app/he-thong/[account]/UserDetailClient.tsx');
    expect(s).toContain("typeof v === 'boolean'");
    expect(s).toContain('Number.isFinite(v)');
    expect(s).not.toContain("v === '' ? '—' : String(v)");
  });
});
