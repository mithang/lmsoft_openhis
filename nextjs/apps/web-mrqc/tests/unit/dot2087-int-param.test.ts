import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf, optionalIntParamOf } from '@/lib/int-param';

/**
 * dot-2087 partial-fix42 — intParamOf (mẫu sett dot-1675, áp 8 portal
 * dot-2086) cho web-mrqc, portal còn sót: trang chủ ?page= và
 * /api/drug-usage ?page=&rows= qua Number() + guard finite/floor
 * (dot-1629) nên '0x10'->16/'1e2'->100/'+2'->2 vẫn thành trang/kích
 * thước giả. Chỉ nguyên thập phân thuần qua; còn lại fallback rồi
 * caller kẹp biên như cũ. yplx giữ chặt hơn mẫu dot-2086 (chỉ '1'/'2'
 * của dot-1629, không nới thành mọi số nguyên).
 */
describe('dot-2087 intParamOf web-mrqc', () => {
  it('nguyên thập phân thuần giữ nguyên (kể cả 0/âm/007/đệm trắng)', () => {
    expect(intParamOf('2', 1)).toBe(2);
    expect(intParamOf('0', 1)).toBe(0);
    expect(intParamOf('-3', 1)).toBe(-3);
    expect(intParamOf('007', 1)).toBe(7);
    expect(intParamOf(' 4 ', 1)).toBe(4);
  });
  it('hex/exponent/lẻ/Infinity/rác/quá safe-integer về fallback', () => {
    for (const bad of ['0x10', '1e2', '1.5', '2.5', '1e999', 'abc', '', '2.0', '+2', '99999999999999999999']) {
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
  it('khóa nguồn: src không còn Number(sp.get/page) trần, yplx vẫn chỉ 1/2', () => {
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
    const drugUsage = readFileSync(join(srcDir, 'app/api/drug-usage/route.ts'), 'utf8');
    expect(drugUsage).toContain("intParamOf(sp.get('page'), 1)");
    expect(drugUsage).toContain("intParamOf(sp.get('rows'), 10)");
    expect(drugUsage).toContain("yplxParam === '1' || yplxParam === '2'");
    const dashboard = readFileSync(join(srcDir, 'app/page.tsx'), 'utf8');
    expect(dashboard).toContain('intParamOf(sp.page, 1)');
    expect(dashboard).toContain("sp.yplx === '1' || sp.yplx === '2'");
  });
});
