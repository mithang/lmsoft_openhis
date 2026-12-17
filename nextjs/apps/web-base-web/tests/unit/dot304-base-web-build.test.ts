import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-304: build tươi web-base-web đỏ ở bước lint vì dot-303 bỏ chỗ dùng
// SYS_ITEMS_BFF trong JSX nhưng để lại import thừa. Test khóa: trang từ điển
// không import lại hằng không dùng (lint no-unused-vars chặn build).
describe('dot-304 web-base-web build', () => {
  it('tu-dien/page.tsx không import SYS_ITEMS_BFF thừa', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/tu-dien/page.tsx'),
      'utf8',
    );
    expect(src).not.toContain('SYS_ITEMS_BFF');
    expect(src).toContain('SYS_ITEMS_HREF');
    expect(src).toContain('SYS_ITEMS_SOURCE');
  });
});
