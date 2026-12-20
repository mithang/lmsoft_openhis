import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2061 (verify57): prose hiển thị '...' -> '…' (residual verify55/56).
describe('dot-2061 partial fix22 base-hosp prose ellipsis', () => {
  it('cách dùng thuốc/trang chủ/catalog chặn dùng …', () => {
    expect(read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx')).toContain('(uống, tiêm, bôi…)');
    expect(read('src/app/page.tsx')).toContain('(thuốc, phí, giường…)');
    expect(read('src/lib/blocked.ts')).toContain('sản phẩm…)');
  });
});
