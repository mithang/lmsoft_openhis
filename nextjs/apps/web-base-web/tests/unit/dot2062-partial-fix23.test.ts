import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { identityText } from '../../src/lib/identity-text';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2062 (verify58): CatalogClient testid/rowKey qua identityText
// — object/mảng/bool/Infinity không thành key/testid, mã đệm trim
// nhất quán base-hosp dot-1962; chuỗi/số hữu hạn giữ nguyên.
describe('dot-2062 partial fix23 base-web', () => {
  it('identityText: chuoi dem/so huu han giu, rac -> rong', () => {
    expect(identityText(' 34 ')).toBe('34');
    expect(identityText(34)).toBe('34');
    for (const rac of [['34'], true, {}, Infinity, NaN, null, undefined]) {
      expect(identityText(rac), String(rac)).toBe('');
    }
  });

  it('CatalogClient testid/rowKey dung identityText, khong String tho', () => {
    const src = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
    expect(src).toContain('identityText(r[searchKeys[0] ?? \'\'])');
    expect(src).toContain('rowKeyFields.map((f) => identityText(row[f]))');
    expect(src).not.toContain("String(row[f] ?? '')");
    expect(src).not.toContain("String(r[searchKeys[0] ?? ''] ?? '')");
  });
});
