import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pdsNumberFieldErrorKind } from '@/lib/form-number';

/**
 * dot-2098 partial-fix53: StockActionPanel bị sót dot-2095 (chỉ
 * ParityPanel) — djlx/operationType/type int gốc gõ 1.5/2147483648
 * qua finite>=0 thành bind int lỗi/trunc; echo "0x10"->16 qua cả
 * helper cũ thành mã giả. Nay panel dùng pdsNumberFieldErrorKind
 * và helper chỉ nhận thập phân thuần (1e2=100 giữ).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2098 pds stock panel number guard', () => {
  it('hex/binary/octal/Infinity chặn, thập phân/scientific thật qua', () => {
    for (const bad of ['0x10', '0b101', '0o17', 'Infinity', 'NaN', 'abc']) {
      expect(pdsNumberFieldErrorKind('1', bad), bad).toBe('nonnegative');
      expect(pdsNumberFieldErrorKind('any', bad), bad).toBe('nonnegative');
    }
    expect(pdsNumberFieldErrorKind('1', '1e2')).toBeNull();
    expect(pdsNumberFieldErrorKind('1', '5.0')).toBeNull();
    expect(pdsNumberFieldErrorKind('any', '1500.50')).toBeNull();
  });

  it('StockActionPanel dùng helper spec backend, không còn finite trần', () => {
    const panel = read('src/components/StockActionPanel.tsx');
    expect(panel).toContain("import { pdsNumberFieldErrorKind } from '@/lib/form-number';");
    expect(panel).toContain('pdsNumberFieldErrorKind(f.step, v)');
    expect(panel).not.toContain('!Number.isFinite(n) || n < 0');
  });
});
