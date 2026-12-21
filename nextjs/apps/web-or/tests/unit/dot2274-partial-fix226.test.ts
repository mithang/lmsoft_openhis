import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, PageDataSchema } from '@/lib/manage-api';

// dot-2274 (partial-fix226, residual verify265; mau web-base-hosp
// dot-2190): spec .NET BaseDataController.GetChargeItemPageAsync
// service null -> FAIL, SUCCESS rows luon List tu GetJoinPageList
// ToPageListAsync(PageIndexOffset(offset,limit),limit,totalNumber),
// total = tong ban ghi. BFF offset=(page-1)*pageSize, limit=pageSize
// -> rows.length xac dinh duy nhat theo (total,page,pageSize).
const good = {
  sfxmId: 1, sfxmCode: '20243326', sfxmmc: 'Phi kham', sfdlCode: '04',
  py: 'PK', dw: 'lan', dj: 0, zfbl: 0, zfxz: '4', mzzybz: '0',
  sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
};
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ ...good, sfxmId: i + 1 }));
const schema = (page: number, pageSize: number) => PageDataSchema(ChargeItemSchema, page, pageSize);

describe('dot-2274 web-or PageDataSchema rows/total invariant (partial-fix226)', () => {
  it('rong that, trang vuot cuoi, full/partial page giu nguyen', () => {
    expect(schema(1, 20).parse({ rows: [], total: 0 })).toMatchObject({ rows: [], total: 0 });
    expect(schema(9999, 20).parse({ rows: [], total: 23949 }).total).toBe(23949);
    expect(schema(1, 20).parse({ rows: rowsOf(20), total: 23949 }).rows).toHaveLength(20);
    // partial page cuoi: total 25, trang 2/20 -> 5 dong
    expect(schema(2, 20).parse({ rows: rowsOf(5), total: 25 }).rows).toHaveLength(5);
    // total < pageSize trang 1
    expect(schema(1, 20).parse({ rows: rowsOf(3), total: 3 }).rows).toHaveLength(3);
  });

  it('rows null/thieu/sai kieu fail-closed (khong con rows ?? [])', () => {
    expect(schema(1, 20).safeParse({ rows: null, total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: 'x', total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: [null], total: 1 }).success).toBe(false);
  });

  it('total rac fail-closed', () => {
    for (const total of [-1, 1.5, NaN, Infinity, '25', null, undefined, Number.MAX_SAFE_INTEGER + 1]) {
      expect(schema(1, 20).safeParse({ rows: [], total }).success, String(total)).toBe(false);
    }
    expect(schema(1, 20).safeParse({ rows: [] }).success).toBe(false);
  });

  it('slice lech invariant fail-closed', () => {
    // thieu dong giua trang, thua dong, rows co ma total 0, trang vuot cuoi ma co dong
    expect(schema(1, 20).safeParse({ rows: rowsOf(19), total: 23949 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: rowsOf(21), total: 23949 }).success).toBe(false);
    expect(schema(2, 20).safeParse({ rows: rowsOf(20), total: 25 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: rowsOf(1), total: 0 }).success).toBe(false);
    expect(schema(9999, 20).safeParse({ rows: rowsOf(1), total: 23949 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: [], total: 5 }).success).toBe(false);
  });

  it('tham so trang rac fail-closed', () => {
    expect(schema(0, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(1.5, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(1, 0).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(NaN, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
  });
});
