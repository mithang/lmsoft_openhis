import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('dot-2030 Base Web text tĩnh cũ', () => {
  it('không khẳng định tĩnh 17/18 khoa, 3 khu/4 dòng', () => {
    for (const f of ['src/app/du-lieu-co-ban/khoa/page.tsx','src/app/du-lieu-co-ban/khu-benh/page.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/17 khoa|18 dòng gồm|3 khu bệnh|\(4 dòng\)/);
    }
  });
});
