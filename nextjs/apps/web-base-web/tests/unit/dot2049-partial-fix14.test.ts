import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-2049 partial-fix14: text(v) hiển thị không còn String(v) thô
// ('[object Object]'/'true'/'Infinity'/trắng) — mẫu PDS dot-2029 /
// MRQC SsoAdminGrids dot-2047.
describe('dot-2049 partial-fix14 Base Web', () => {
  it('Users/UserDetail text() + fmt lưới có guard kiểu', () => {
    for (const f of [
      'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
      'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
    ]) expect(read(f)).toContain("typeof v === 'boolean'");
    // dot-2054 supersede: fmt browse qua identityText, object/
    // bool -> '—' thay JSON/'Có' làm mã.
    for (const f of ['src/components/ChargeFeeBrowse.tsx', 'src/components/ServerPagedBrowse.tsx']) {
      expect(read(f)).toContain("return identityText(v) || '—';");
      expect(read(f)).not.toContain('JSON.stringify(v)');
    }
  });
});
