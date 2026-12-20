import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 PDS', () => {
  it('placeholder trang chu dung …, placeholder JSON giu ...', () => {
    expect(read('src/app/page.tsx')).toContain('mã tra nhanh…"');
    // Placeholder JSON la vi du gia tri, "..." o day giu nguyen co y.
    expect(read('src/app/nhap-kho/page.tsx')).toContain('Pdh');
    expect(read('src/app/nhap-kho/page.tsx')).toContain('...');
  });
});
