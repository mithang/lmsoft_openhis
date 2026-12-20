import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2034: lib cầu nối dot-136 (phi-mo) chết 0 importer — trang /phi-mo đã
// parity thật dot-152 (PhiMoClient), hằng số cầu nối + test duy nhất đã gỡ.
// Catalog chặn Report Server thật (lib/blocked) giữ nguyên.
describe('dot-2034 web-or partial fix4', () => {
  it('lib cầu nối chết đã gỡ, trang phí mổ thật giữ nguyên', () => {
    expect(existsSync(join(process.cwd(), 'src/lib/phi-mo.ts'))).toBe(false);
    const page = readFileSync(join(process.cwd(), 'src/app/phi-mo/page.tsx'), 'utf-8');
    expect(page).toContain('PhiMoClient');
    expect(page).not.toContain("from '@/lib/phi-mo'");
  });
});
