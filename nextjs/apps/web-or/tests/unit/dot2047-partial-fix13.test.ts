import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 OR', () => {
  it('placeholder trang chu dung …', () => {
    const s = read('src/app/page.tsx');
    expect(s).toContain('mã tra nhanh…"');
    expect(s).not.toContain('mã tra nhanh..."');
  });
});
