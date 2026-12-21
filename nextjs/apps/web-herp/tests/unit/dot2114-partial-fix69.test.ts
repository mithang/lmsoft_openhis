import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpRowActionHasGarbageParam } from '@/lib/herp-actions';
import { HerpRowsSchema } from '@/lib/herp-api';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2114 (partial-fix69): kind 'rows' z.array(HerpRowSchema) trần
// vỡ cả danh sách vì 1 dòng rác (pagedRows dot-2108 đã lọc); djId
// long/djlx int (BillApprovalDTO.cs) qua numberParams thập phân
// thuần nhận '5.5'/0/-1/1e21 thành duyệt/xóa tạm chứng từ giả,
// trong khi PSL decimal (PurchaseDeliveryVO.cs) phải giữ lẻ.
describe('dot-2114 herp rows + positiveIntegerParams (partial-fix69)', () => {
  it('HerpRowsSchema: dòng rác fail-closed, giữ dòng object thật (dot-2207)', () => {
    expect(HerpRowsSchema.safeParse([{ a: 1 }, null, 5, 'x', [1], true, { b: 2 }]).success)
      .toBe(false);
    expect(HerpRowsSchema.parse([{ a: 1 }, { b: 2 }])).toEqual([{ a: 1 }, { b: 2 }]);
    expect(HerpRowsSchema.parse([])).toEqual([]);
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(HerpRowsSchema.safeParse(bad).success, String(bad)).toBe(false);
    }
  });

  const spec = {
    nestedParams: {
      key: 'dto',
      params: { djId: 'crkId', djlx: 'djlx', shzt: '=1' },
      numberParams: ['djId', 'djlx'],
      positiveIntegerParams: ['djId', 'djlx'],
    },
  };
  it('djId/djlx nguyên dương qua, lẻ/0/âm/1e21/chuỗi cực dài chặn', () => {
    expect(herpRowActionHasGarbageParam(spec, { crkId: 5, djlx: '2' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(spec, { crkId: ' 5 ', djlx: 2 }, {})).toBe(false);
    for (const bad of [5.5, '5.5', 0, '0', -1, '-1', 1e21, '9999999999999999999', '0x10', '1e2', true, [5], '']) {
      expect(herpRowActionHasGarbageParam(spec, { crkId: bad, djlx: 2 }, {}), String(bad)).toBe(true);
      expect(herpRowActionHasGarbageParam(spec, { crkId: 5, djlx: bad }, {}), String(bad)).toBe(true);
    }
  });
  it('PSL decimal không khai positiveIntegerParams: lẻ vẫn qua như cũ', () => {
    const psl = {
      nestedParams: {
        key: 'vo',
        params: { PSL: 'PSL' },
        numberParams: ['PSL'],
      },
    };
    expect(herpRowActionHasGarbageParam(psl, { PSL: '5.5' }, {})).toBe(false);
    expect(herpRowActionHasGarbageParam(psl, { PSL: 0 }, {})).toBe(false);
  });
  it('config duyệt/tạm lưu khai positiveIntegerParams, giao hàng PSL không khai', () => {
    expect(read('src/app/chung-tu/duyet/page.tsx'))
      .toContain("positiveIntegerParams: ['djId', 'djlx']");
    expect(read('src/app/chung-tu/tam-luu/page.tsx'))
      .toContain("positiveIntegerParams: ['djId', 'djlx']");
    expect(read('src/app/mua-hang/giao-hang/page.tsx'))
      .not.toContain('positiveIntegerParams');
  });
});
