import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2098 partial-fix53: px menu/vai trò còn Number() trần —
 * echo "0x10"->16 qua safe-integer thành thứ tự giả. Nay chỉ
 * thập phân thuần, 1e2=100/5.0=5 giữ (dot-2094), câu lỗi cũ.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2098 sso px number guard', () => {
  it('cả hai client chặn hex trước Number(), giữ câu lỗi cũ', () => {
    for (const p of [
      'src/app/quan-tri/menu/MenuWriteClient.tsx',
      'src/app/quan-tri/vai-tro/RoleClient.tsx',
    ]) {
      const src = read(p);
      expect(src, p).toContain('dot-2098');
      expect(src, p).toMatch(/form\.px[\s\S]*?\\d\+\(\\\.\\d\*\)\?/);
      expect(src, p).toContain('Trường Thứ tự phải là số nguyên không âm');
    }
  });
});
