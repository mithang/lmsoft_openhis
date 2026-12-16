import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: trường select/radio cố định gốc CIS không để text/number tự do. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select CIS', () => {
  it('workspace: sylx 0/1, zxdlb phiếu, yzxz qb/2/1, zyxz trống/0/1', () => {
    const t = read('src/lib/cis-workspaces.ts');
    expect(t).toContain("name: 'sylx'");
    expect(t).toContain("{ value: '0', label: '0 — Báo hỏng' }");
    expect(t).toContain("{ value: 'yzd', label: 'Phiếu y lệnh' }");
    expect(t).toContain("defaultValue: 'qb'");
    expect(t).toContain("{ value: '0', label: '0 — Tạm thời' }, { value: '1', label: '1 — Dài hạn' }");
    expect(read('src/components/CisWorkspace.tsx')).toContain('f.options ? (');
  });
  it('write: Yzxz/yzxz 1/2, zt 1/0, yzlb chữ, sqzt 1-4 là select', () => {
    const t = read('src/lib/cis-write.ts');
    expect(t).toContain("{ value: '1', label: '1 — Tạm thời' }, { value: '2', label: '2 — Dài hạn' }");
    expect(t).toContain("{ value: '1', label: '1 — Hiệu lực' }");
    expect(t).toContain("{ value: 'Tạm thời', label: 'Tạm thời' }");
    expect(t).toContain("{ value: '4', label: '4 — Đã trả lại' }");
    expect(read('src/components/CisWriteForm.tsx')).toContain('f.options ? (');
  });
});
