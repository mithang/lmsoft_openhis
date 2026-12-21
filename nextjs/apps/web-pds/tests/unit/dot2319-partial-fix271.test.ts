import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  StockQueryDataSchema, StockRowSchema, typedRows,
} from '@/lib/pds-api';

// dot-2319 (partial-fix271, verify311): field-level StockRowSchema
// web-pds. Spec .NET: StockController.cs:46-54 ->
// DrugStorageApp.StockQuery cs:168-188 (yplist rỗng -> data null,
// còn lại drugStockInfos List + AddRange SelectStock) ->
// DrugStoragePartDmnService.SelectStock cs:367-386 SQL
// ypCode=kcxx.ypdm, ypmc=yp.ypmc (INNER JOIN V_S_xt_yp zt='1'),
// lyyf=kcxx.yfbmCode, lyyfmc=yfbm.yfbmmc (LEFT JOIN xt_yfbm
// zt='1'), SUM(kcsl) AS kcsl / SUM(djsl) / SUM(kcsl-djsl) kysl,
// WHERE equality + kcxx.zt='1' GROUP BY. DTO DrugStockInfo
// (StockQueryResponseDTO.cs:19-56) string x4 + int x3; alias SQL
// kcsl != DTO kscl nên kscl luôn 0. Probe SELECT read-only
// 2026-12-21 superset reachable: 602 nhóm/1114 dòng zt='1',
// cột nguồn NOT NULL, ypCode/ypmc/lyyf null/trắng 0/602,
// djsl 0..20, kysl 0..2000 (0 thật nhiều), lyyfmc 0/602 nhưng
// LEFT JOIN -> null cấu trúc khi dược tắt/xóa. Trước đây dòng
// {}/all-null qua guard lỏng dot-2075 -> 200 tồn giả; nay
// fail-closed (route 502), [] + data null + lyyfmc null giữ.
const ROW = {
  // Fixture thật dot-73: Hong hoa kho 00000018 kscl 0 djsl 10 kysl 990.
  ypCode: '01002022', ypmc: 'Hong hoa', lyyf: '00000018',
  lyyfmc: 'Nha thuoc Y hoc co truyen', kscl: 0, djsl: 10, kysl: 990,
};
const REQ = ['ypCode', 'ypmc', 'lyyf', 'kscl', 'djsl', 'kysl'] as const;
const REQ_STR = ['ypCode', 'ypmc', 'lyyf'] as const;
const REQ_INT = ['kscl', 'djsl', 'kysl'] as const;

describe('dot-2319 web-pds StockRow field-level (partial-fix271)', () => {
  it('dòng thật + 0 thật + [] rỗng thật + passthrough giữ nguyên', () => {
    expect(StockRowSchema.parse(ROW)).toMatchObject(ROW);
    expect(StockRowSchema.parse({ ...ROW, kscl: 0, djsl: 0, kysl: 0 }).kysl).toBe(0);
    expect(typedRows(StockRowSchema).parse([])).toEqual([]);
    expect(StockQueryDataSchema.parse({ drugStockInfos: [] }).drugStockInfos).toEqual([]);
    expect(StockRowSchema.parse({ ...ROW, extraField: 'x' }))
      .toMatchObject({ ...ROW, extraField: 'x' });
  });

  it('{}/all-null/thiếu/null/trắng/sai kiểu field bắt buộc fail-closed', () => {
    expect(StockRowSchema.safeParse({}).success).toBe(false);
    expect(StockRowSchema.safeParse(
      Object.fromEntries(Object.keys(ROW).map((k) => [k, null])),
    ).success).toBe(false);
    for (const f of REQ) {
      const missing = { ...ROW } as Record<string, unknown>;
      delete missing[f];
      expect(StockRowSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      expect(StockRowSchema.safeParse({ ...ROW, [f]: null }).success, `null ${f}`).toBe(false);
    }
    for (const f of REQ_STR) {
      for (const bad of ['', '  ', 42, true, ['A'], { v: 'A' }]) {
        expect(StockRowSchema.safeParse({ ...ROW, [f]: bad }).success,
          `${f} ${String(bad)}`).toBe(false);
      }
    }
    for (const f of REQ_INT) {
      for (const bad of [1.5, '10', true, NaN, Infinity, -Infinity, [10], { v: 10 }]) {
        expect(StockRowSchema.safeParse({ ...ROW, [f]: bad }).success,
          `${f} ${String(bad)}`).toBe(false);
      }
    }
    // Dòng rác lẫn dòng thật fail cả mảng (không lọc lặng).
    expect(StockQueryDataSchema.safeParse({
      drugStockInfos: [ROW, {}],
    }).success).toBe(false);
  });

  it('lyyfmc null/thiếu/trắng thật (LEFT JOIN) giữ, sai kiểu fail-closed', () => {
    expect(StockRowSchema.parse({ ...ROW, lyyfmc: null }).lyyfmc).toBeNull();
    expect(StockRowSchema.parse({ ...ROW, lyyfmc: '' }).lyyfmc).toBe('');
    const missing = { ...ROW } as Record<string, unknown>;
    delete missing.lyyfmc;
    expect(StockRowSchema.safeParse(missing).success).toBe(true);
    for (const bad of [42, true, ['Kho'], { v: 'Kho' }]) {
      expect(StockRowSchema.safeParse({ ...ROW, lyyfmc: bad }).success,
        `lyyfmc ${String(bad)}`).toBe(false);
    }
  });

  it('source-lock: req/strictNullable + fallback data null giữ nguyên', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(src).toContain('ypCode: reqStr,');
    expect(src).toContain('lyyfmc: strictNullableStr,');
    expect(src).toContain('kysl: reqInt,');
    expect(src).not.toContain('ypCode: nullableStr,');
    // data null toàn phần (yplist rỗng, DrugStorageApp.cs:170)
    // vẫn là rỗng thật ở caller, không siết lây.
    expect(src).toContain('return data?.drugStockInfos ?? [];');
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/pds/stock/route.ts'), 'utf8',
    );
    expect(route).toContain('status: 502');
  });
});
