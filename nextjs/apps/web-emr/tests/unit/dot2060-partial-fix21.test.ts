import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { identityText, isNonFiniteText } from '@/lib/identity-text';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2060 (verify56): residual verify55 — EMR link String(r.Zyh)
// biến bool/object/mảng/Infinity thành số nhập viện giả trên href
// và khớp giả khi tìm chi tiết; nay identityText.
describe('dot-2060 partial fix21 EMR identityText + link Zyh', () => {
  it('identityText chỉ chuỗi trim/số hữu hạn, rác thành rỗng', () => {
    expect(identityText(' 000123 ')).toBe('000123');
    expect(identityText(123)).toBe('123');
    expect(identityText(0)).toBe('0');
    for (const v of [true, false, {}, [], ['000123'], Infinity, -Infinity, NaN, 'Infinity', 'NaN', '   ', null, undefined]) {
      expect(identityText(v)).toBe('');
    }
    expect(isNonFiniteText('-Infinity')).toBe(true);
    expect(isNonFiniteText('000123')).toBe(false);
  });
  it('link bệnh án + find chi tiết + row-key trang chủ qua identityText', () => {
    const views = read('src/components/EmrRecordViews.tsx');
    expect(views).toContain('encodeURIComponent(identityText(r.Zyh))');
    expect(views).toContain("identityText(r.Zyh) !== '' && identityText(r.Zyh) === applied");
    expect(views).not.toMatch(/String\(r\.Zyh/);
    const home = read('src/app/page.tsx');
    expect(home).toContain("identityText(r.zyh) || identityText(r.Zyh) || 'row'");
    expect(home).not.toContain('String(r.zyh ?? r.Zyh ?? i)');
  });
});
