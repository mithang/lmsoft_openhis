import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2094 (verify89): px menu/vai trò int? gốc (SysModuleEntity/
// RoleInput) — client finite>=0 cho 1.5/1e30 qua rồi binder int
// từ chối. Nay nguyên int32; 1e2=100/5.0=5 type=number giữ nguyên.
describe('dot-2094 partial fix49 SSO px integer', () => {
  it('MenuWriteClient/RoleClient chặn px lẻ/vượt int32', () => {
    for (const p of [
      'src/app/quan-tri/menu/MenuWriteClient.tsx',
      'src/app/quan-tri/vai-tro/RoleClient.tsx',
    ]) {
      const src = read(p);
      expect(src, p).toContain('!Number.isSafeInteger(Number(form.px))');
      expect(src, p).toContain('Number(form.px) > 2147483647');
      expect(src, p).toContain('Trường Thứ tự phải là số nguyên không âm');
      expect(src, p).not.toContain('Trường Thứ tự phải là số không âm');
    }
  });
});
