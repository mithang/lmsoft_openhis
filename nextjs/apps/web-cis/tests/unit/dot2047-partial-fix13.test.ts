import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 CIS', () => {
  it('ma to chuc cat 8 ky tu co title day du', () => {
    const s = read('src/components/RealMenu.tsx');
    expect(s).toContain('title={payload.organizeId ?? undefined}');
    expect(s).toContain('orgStatusLabel(payload.organizeName, payload.organizeId)');
  });
  it('placeholder trang chu dung …', () => {
    expect(read('src/app/page.tsx')).toContain('mã tra nhanh…"');
  });
});
