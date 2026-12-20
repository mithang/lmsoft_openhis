import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2061 (verify57): prose hiển thị '...' -> '…' (residual verify55/56).
describe('dot-2061 partial fix22 base-web prose ellipsis', () => {
  it('cách dùng thuốc/đơn vị thuốc/từ điển dùng …', () => {
    expect(read('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx')).toContain('(uống, tiêm, bôi…)');
    expect(read('src/app/du-lieu-co-ban/don-vi-thuoc/page.tsx')).toContain('viên, gói, lọ…');
    expect(read('src/app/tu-dien/page.tsx')).toContain('quốc tịch…)');
  });
});
