import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
describe('dot-2049 partial-fix14 SSO', () => {
  it('SysLog text() object/bool/trắng không thô', () => {
    const s = read('src/app/quan-tri/nhat-ky/SysLogClient.tsx');
    expect(s).not.toContain('JSON.stringify(v)'); // dot-2057
    expect(s).not.toContain("v === '' ? '—' : String(v)");
  });
});
