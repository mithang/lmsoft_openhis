import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2121 (partial-fix76): px int? (SysModuleEntity.cs menu,
// RoleInput.cs vai trò) — echo khoảng trắng qua validate trim
// (dot-2094/2098) rồi form.px ? Number(form.px) : null cho
// Number(' ')=0, ghi thứ tự 0 giả thay null.
describe('dot-2121 sso px whitespace (partial-fix76)', () => {
  it('menu + vai trò: px trim trước Number, whitespace -> null', () => {
    for (const rel of [
      'src/app/quan-tri/menu/MenuWriteClient.tsx',
      'src/app/quan-tri/vai-tro/RoleClient.tsx',
    ]) {
      const src = read(rel);
      expect(src, rel).toContain('px: form.px.trim() ? Number(form.px.trim()) : null');
      expect(src, rel).not.toContain('px: form.px ? Number(form.px) : null');
    }
  });
});
