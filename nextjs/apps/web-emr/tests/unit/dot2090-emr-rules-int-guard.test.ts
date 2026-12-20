import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { intParamOf } from '@/lib/int-param';

/**
 * dot-2090 partial-fix45 — /api/emr/rules emrInt/emrIntOrNull từng
 * Number(v) trần: rulesDay="0x10"->16/"1e2"->100/"5.0"->5/'+5'->5
 * thành số ngày/thứ tự giả ghi thẳng SubmitRule. Nay chuỗi qua
 * intParamOf (chỉ nguyên thập phân thuần, họ dot-1675/2086..2089),
 * dạng hỏng -> NaN -> refine 400; số JSON nguyên và px rỗng/null giữ
 * nguyên semantics dot-1407.
 */
const route = readFileSync(
  join(process.cwd(), 'src/app/api/emr/rules/route.ts'),
  'utf8',
);

describe('dot-2090 emr rules int guard', () => {
  it('route không còn Number(v) trần, dùng intParamOf cho cả hai schema', () => {
    expect(route).not.toContain('Number(v)');
    expect(route).toContain("import { intParamOf } from '@/lib/int-param';");
    expect(route.match(/intParamOf\(v, NaN\)/g)).toHaveLength(2);
  });

  it('nguyên thập phân qua; hex/scientific/thập phân/rỗng/tràn safe-int hỏng', () => {
    expect(intParamOf('7', NaN)).toBe(7);
    expect(intParamOf(' 007 ', NaN)).toBe(7);
    expect(intParamOf('-3', NaN)).toBe(-3);
    for (const bad of ['0x10', '1e2', '5.0', '+5', '', '  ', 'abc', '99999999999999999999']) {
      expect(Number.isNaN(intParamOf(bad, NaN))).toBe(true);
    }
  });
});
