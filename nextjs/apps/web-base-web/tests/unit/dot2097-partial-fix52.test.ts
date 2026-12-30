import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf } from '@/lib/int-param';

/**
 * dot-2097 partial-fix52: base-bff page/rows còn Number() trần —
 * page=0x10->16, 1e2->100, 1.5->1 thành trang giả, chuỗi nguyên
 * khổng lồ thành 1e20 xuống bind Pagination int? gốc tràn mờ.
 * Nay qua intParamOf (dot-2086) + trần int32, hỏng về mặc định cũ
 * page 1/rows 20. Form number BaseCrudClient đã rà dot-1886..
 * 1914 nên không đổi.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2097 base-bff page/rows', () => {
  it('nguyên thập phân thuần qua, hex/scientific/lẻ/khổng lồ về fallback', () => {
    expect(intParamOf('2', NaN)).toBe(2);
    expect(intParamOf('007', NaN)).toBe(7);
    expect(intParamOf('2147483647', NaN)).toBe(2147483647);
    for (const bad of ['0x10', '1e2', '1.5', 'abc', '99999999999999999999', '']) {
      expect(Number.isNaN(intParamOf(bad, NaN))).toBe(true);
    }
  });

  it('base-bff dùng intParamOf + trần int32, không còn Number(payload[k])', () => {
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain("import { intParamOf } from './int-param';");
    // dot-3417: guard hiện tại viết n < 1 || n > trần (sau Number.isSafeInteger).
    expect(bff).toContain('!Number.isSafeInteger(n) || n < 1 || n > 2147483647');
    expect(bff).not.toContain('Number(payload[k])');
  });
});
