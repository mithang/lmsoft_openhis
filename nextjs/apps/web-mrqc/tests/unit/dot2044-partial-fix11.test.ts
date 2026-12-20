import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-2044 partial-fix11: placeholder '...' -> '…' đồng nhất portal. */
describe('dot-2044 MRQC placeholder', () => {
  it('benh-nhan-trung-tam dùng dấu …', () => {
    const page = readFileSync(
      join(process.cwd(), 'src/app/benh-nhan-trung-tam/page.tsx'),
      'utf8',
    );
    expect(page).toContain("placeholder: 'Số nhập viện / tên bệnh nhân…'");
    expect(page).not.toContain("placeholder: 'Số nhập viện / tên bệnh nhân...'");
  });
});
