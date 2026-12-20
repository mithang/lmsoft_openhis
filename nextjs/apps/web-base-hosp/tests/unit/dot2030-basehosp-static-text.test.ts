import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('dot-2030 Base HOSP text tĩnh cũ', () => {
  it('không khẳng định tĩnh 17/18 khoa, 0 dòng vật tư, 1 bệnh nhân mẫu', () => {
    for (const f of ['src/app/to-chuc/khoa-phong/page.tsx','src/app/du-lieu-co-ban/vat-tu/page.tsx','src/components/MaterialSearch.tsx','src/components/WardBedClient.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/17 khoa|18 dòng gồm|hiện có 0 dòng|1 bệnh nhân ở giường/);
    }
  });
});
