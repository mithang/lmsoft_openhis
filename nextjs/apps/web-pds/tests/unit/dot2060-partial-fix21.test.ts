import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { identityText, isNonFiniteText } from '@/lib/identity-text';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2060 (verify56): residual verify55 — PDS MedicineSearch href
// String(row.ypCode) biến bool/object/mảng/Infinity thành mã chi
// tiết giả; nay identityText (mẫu dot-2053/2054/2058 + chuỗi
// 'Infinity'/'NaN' cũng rác).
describe('dot-2060 partial fix21 PDS identityText + href thuốc', () => {
  it('identityText chỉ chuỗi trim/số hữu hạn, rác thành rỗng', () => {
    expect(identityText(' YP01 ')).toBe('YP01');
    expect(identityText(7)).toBe('7');
    expect(identityText(0)).toBe('0');
    for (const v of [true, false, {}, [], ['YP01'], Infinity, -Infinity, NaN, 'Infinity', '-Infinity', ' NaN ', '   ', null, undefined]) {
      expect(identityText(v)).toBe('');
    }
    expect(isNonFiniteText('Infinity')).toBe(true);
    expect(isNonFiniteText('YP01')).toBe(false);
  });
  it('href/dedupe/row-key MedicineSearch qua identityText, không String(row', () => {
    const s = read('src/components/MedicineSearch.tsx');
    expect(s).toContain('encodeURIComponent(identityText(row.ypCode))');
    expect(s).toContain('const ypId = identityText(r.ypId);');
    expect(s).toContain('const ypCode = identityText(r.ypCode);');
    expect(s).toContain("identityText(row.ypId) || identityText(row.ypCode)");
    expect(s).not.toMatch(/String\(row\./);
    expect(s).not.toContain('key={row.ypId ?? row.ypCode ?? row.ypmc}');
  });
});
