import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, PageDataSchema } from '@/lib/manage-api';

// dot-2292 (partial-fix244, residual verify284; mau web-base-hosp
// dot-2190 + web-or dot-2274 cung endpoint): spec .NET truc tiep
// BaseDataController.cs:116-128 GetChargeItemPageAsync service
// null -> FAIL, chi SUCCESS kem Data=itemData;
// ChargeItemService.cs:74/98/149 -> BaseDmnService.cs:256-264
// GetJoinPageList luon rows=ToPageListAsync(PageIndexOffset(
// offset,limit),limit,totalNumber), total=totalNumber int
// (PageResponse.cs:6), Adapt cung kieu — rows luon List khi
// SUCCESS, khong nhanh rows null/thieu (PageResponse.cs:15 rows
// T? chi la khai bao generic). BFF offset=(page-1)*pageSize,
// limit=pageSize -> rows.length xac dinh duy nhat theo
// (total,page,pageSize).
const good = {
  sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
  py: 'P', dw: 'lan', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0',
  sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
};
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ ...good, sfxmId: i + 1 }));
const schema = (page: number, pageSize: number) => PageDataSchema(ChargeItemSchema, page, pageSize);

describe('dot-2292 web-mrms PageDataSchema rows/total invariant (partial-fix244)', () => {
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

  it('source-lock: PageDataSchema strict, khong nullable/optional/rows ?? []', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('rows: typedRows<z.output<T>>(rowSchema),');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()');
    expect(manage).not.toContain('data.rows ?? []');
    expect(manage).toContain('PageDataSchema(ChargeItemSchema, page, pageSize)');
  });
});
