import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';

/**
 * dot-2086 partial-fix41 — intParamOf (mẫu sett dot-1675) cho web-base-hosp:
 * page/rows/yplx qua Number() trần nhận hex/exponent/lẻ/Infinity thành
 * trang/lọc giả. Chỉ nguyên thập phân thuần qua; còn lại fallback.
 */
describe('dot-2086 intParamOf web-base-hosp', () => {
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
  it('optionalIntParamOf: hợp lệ giữ, rác -> undefined (không lọc giả)', () => {
    expect(optionalIntParamOf('1')).toBe(1);
    expect(optionalIntParamOf('0x1')).toBeUndefined();
    expect(optionalIntParamOf('abc')).toBeUndefined();
    expect(optionalIntParamOf(null)).toBeUndefined();
  });
  it('khóa nguồn: src không còn Number(sp.get/page) trần', () => {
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
      /Number\(sp\.get|Number\(req\.nextUrl|Number\(sp\.page/.test(readFileSync(f, 'utf8')),
    );
    expect(bad).toEqual([]);
  });
});

import { parsePageParams, pageOffset } from '@/lib/manage-api';
describe('dot-2086 parsePageParams/pageOffset web-base-hosp', () => {
  it('page=0x10/1e2/1.5 throw 400 như cũ, page=2 qua', () => {
    for (const q of ['page=0x10', 'page=1e2', 'page=1.5', 'pageSize=0x10']) {
      expect(() => parsePageParams(new URLSearchParams(q))).toThrow();
    }
    expect(parsePageParams(new URLSearchParams('page=2&pageSize=50'))).toEqual({ page: 2, pageSize: 50 });
    expect(pageOffset(3, 20)).toBe(40);
    expect(pageOffset(NaN, 1.5)).toBe(0);
  });
});

