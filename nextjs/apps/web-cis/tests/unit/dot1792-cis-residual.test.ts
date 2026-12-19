import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1792 CIS residual (stacked dot-1775 2b0a51621):
 * - Residual dot-1775: LoginForm/RoundingList/OutpRegSearch còn
 *   `!json?.ok` truthy vì source-lock dot-1619/1631 pin nguyên văn
 *   substring `!res.ok || !json?.ok` — ok:'false'/1 qua guard như
 *   thành công. Nay giữ nguyên văn tiền tố đó (lock không phá) và
 *   chặt thêm `|| json?.ok !== true` phía sau: ok phải đúng true
 *   như mọi component còn lại từ dot-1775.
 * Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1792 ok phải đúng true ở 3 guard source-lock', () => {
  it('LoginForm: tiền tố dot-1619 nguyên văn + !== true', () => {
    const code = src('components/LoginForm.tsx');
    expect(code).toContain('!res.ok || !json?.ok');
    expect(code).toContain('if (!res.ok || !json?.ok || json?.ok !== true) {');
  });

  it('RoundingList/OutpRegSearch: tiền tố dot-1631 nguyên văn + !== true', () => {
    for (const rel of [
      'components/RoundingList.tsx',
      'components/OutpRegSearch.tsx',
    ]) {
      const code = src(rel);
      expect(code, rel).toContain('!res.ok || !json?.ok');
      expect(code, rel).toContain(
        'if (!res.ok || !json?.ok || json?.ok !== true || !Array.isArray(json.data)) {',
      );
      expect(code, rel).toContain('.json().catch(() => null)');
    }
  });

  it('không còn guard ok truthy trần trong 3 file', () => {
    for (const rel of [
      'components/LoginForm.tsx',
      'components/RoundingList.tsx',
      'components/OutpRegSearch.tsx',
    ]) {
      const code = src(rel);
      // Mọi lần xuất hiện `!json?.ok` đều phải đi kèm mệnh đề chặt
      // `json?.ok !== true` ngay sau trong cùng guard.
      const bare = code.match(/!json\?\.ok(?!\s*\|\|\s*json\?\.ok !== true)/g);
      expect(bare, rel).toBeNull();
    }
  });
});
