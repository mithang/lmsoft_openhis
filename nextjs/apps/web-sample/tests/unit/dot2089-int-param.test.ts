import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';

/**
 * dot-2089 partial-fix44 — web-sample còn Number(sp.get(...)) trần ở
 * drug-usage/users/page: page=0x10->16, page=1e999->Infinity (JSON
 * null), yplx=0x2->2 lọc giả, yplx=abc->NaN gửi upstream. Nay qua
 * intParamOf (mẫu sett dot-1675): nguyên thập phân thuần, còn lại
 * fallback/undefined như param hỏng cũ.
 */
describe('dot-2089 intParamOf web-sample', () => {
  it('nguyên thập phân thuần giữ nguyên (kể cả 0/âm/007/đệm trắng)', () => {
    expect(intParamOf('2', 1)).toBe(2);
    expect(intParamOf('0', 1)).toBe(0);
    expect(intParamOf('-3', 1)).toBe(-3);
    expect(intParamOf('007', 1)).toBe(7);
    expect(intParamOf(' 4 ', 1)).toBe(4);
  });
  it('hex/exponent/lẻ/Infinity/rác/quá safe-integer về fallback', () => {
    for (const bad of ['0x10', '1e2', '1.5', '1e999', 'abc', '', '2.0', '+2', '99999999999999999999']) {
      expect(intParamOf(bad, 1)).toBe(1);
    }
    expect(intParamOf(null, 10)).toBe(10);
    expect(intParamOf(undefined, 10)).toBe(10);
  });
  it('optionalIntParamOf (yplx): hợp lệ giữ, rác -> undefined', () => {
    expect(optionalIntParamOf('1')).toBe(1);
    expect(optionalIntParamOf('2')).toBe(2);
    expect(optionalIntParamOf('0x2')).toBeUndefined();
    expect(optionalIntParamOf('abc')).toBeUndefined();
    expect(optionalIntParamOf(null)).toBeUndefined();
  });
  it('khóa nguồn: src không còn Number(sp.get/sp.page) trần', () => {
    const srcDir = join(process.cwd(), 'src');
    const files: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d)) {
        const p = join(d, e);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e)) files.push(p);
      }
    };
    walk(srcDir);
    const bad = files.filter((f) =>
      /Number\(sp\.get|Number\(sp\.page/.test(readFileSync(f, 'utf8')),
    );
    expect(bad).toEqual([]);
  });
});
