import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ybbzLabelClient } from '../../src/components/MedicineDetail';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2062 (verify58): CatalogClient testid/rowKey + ybbzLabelClient
// qua identityText — object/mảng/bool/Infinity không thành
// key/testid/nhãn giả; chuỗi/số hữu hạn giữ nguyên.
describe('dot-2062 partial fix23 base-hosp', () => {
  it('ybbz: 1/0/dem giu nhan, rac -> —', () => {
    expect(ybbzLabelClient('1')).toBe('Có');
    expect(ybbzLabelClient(' 0 ')).toBe('Không');
    expect(ybbzLabelClient(1)).toBe('Có');
    expect(ybbzLabelClient(0)).toBe('Không');
    expect(ybbzLabelClient('9')).toBe('9');
    for (const rac of [[1], ['0'], true, false, {}, Infinity, NaN, 'Infinity', null, undefined, '   ']) {
      expect(ybbzLabelClient(rac), String(rac)).toBe('—');
    }
  });

  it('CatalogClient testid/rowKey dung identityText, khong String tho', () => {
    const src = read('src/components/CatalogClient.tsx');
    expect(src).toContain("import { identityText } from '@/lib/identity-text';");
    expect(src).toContain('identityText(r[searchKeys[0] ?? \'\'])');
    expect(src).toContain('rowKeyFields.map((f) => identityText(row[f]))');
    expect(src).not.toContain("String(row[f] ?? '')");
    expect(src).not.toContain("String(r[searchKeys[0] ?? ''] ?? '')");
  });
});
