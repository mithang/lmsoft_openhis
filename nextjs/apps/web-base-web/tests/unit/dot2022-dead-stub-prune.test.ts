// dot-2022: go chuoi stub chet MasterDataPage/BlockedActionForm/BlockedPanel
// (0 importer ngoai chuoi, trang that BaseCrudClient da thay tu dot-147)
// + friendlyErrorMessage thay String(reason) ([object Object]/"Error: ..."
// tho) o trang chu/connection-status. Catalog chan that (master-data/
// authcode/BHYT...) giu nguyen - khong tu quyet blocker user/vendor.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const src = walk(join(appRoot, 'src'))
  .filter((f) => /\.tsx?$/.test(f))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');

describe('dot-2022 dead stub prune + friendly error', () => {
  it('khong con file component stub chet', () => {
    for (const c of ['MasterDataPage.tsx', 'BlockedActionForm.tsx', 'BlockedPanel.tsx']) {
      expect(existsSync(join(appRoot, 'src/components', c)), c).toBe(false);
    }
  });
  it('khong import/render stub chet trong src', () => {
    expect(src).not.toMatch(/from '[^']*\/(MasterDataPage|BlockedPanel|BlockedActionForm)'/);
    expect(src).not.toMatch(/<(MasterDataPage|BlockedPanel|BlockedActionForm)[\s>]/);
  });
  it('khong con String(reason) tho, dung friendlyErrorMessage', () => {
    expect(src).not.toMatch(/String\([^)]*\.reason\)/);
    expect(src).toContain('friendlyErrorMessage(');
  });
});
