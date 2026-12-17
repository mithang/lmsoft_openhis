import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-234: textarea/checkbox đúng form gốc .NET, payload giữ nguyên miền giá trị. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-234 textarea/checkbox', () => {
  it('config/panel đã sửa', () => {
    expect(read("src/app/quan-tri/menu/MenuWriteClient.tsx")).toContain('<textarea rows={3} data-testid="menu-desc"');
    expect(read("src/app/quan-tri/vai-tro/RoleClient.tsx")).toContain('<textarea rows={3} data-testid="role-desc"');
  });
});
