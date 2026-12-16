import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-223: trường bắt buộc form gốc .NET phải có trong config Next.js. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-223 trường bắt buộc SSO', () => {
  it('vai trò có OrganizeId bắt buộc; menu Target bắt buộc', () => {
    expect(read('src/app/quan-tri/vai-tro/RoleClient.tsx')).toContain('role-organize');
    expect(read('src/app/quan-tri/menu/MenuWriteClient.tsx')).toContain('menu-target');
  });
});
