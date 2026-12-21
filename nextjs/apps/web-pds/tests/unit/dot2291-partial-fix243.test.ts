import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysItemGroupSchema } from '@/lib/catalog';
import { baseApiTypedRows, BaseApiMenuRowsSchema } from '@/lib/baseapi';
import { MedicinePageDataSchema, StockQueryDataSchema } from '@/lib/pds-api';

// dot-2291 (partial-fix243, verify283): đóng residual nullable
// web-pds catalog.ts:106,132 + pds-api.ts:263,305 theo spec .NET
// trực tiếp từng endpoint (mẫu web-base-web dot-2282, web-cis
// dot-2289, web-mrms dot-2290; đối chứng web-mrqc WaitProc
// Data=null là rỗng thật nên giữ — ở PDS chỉ nhánh data null của
// Stock/query là rỗng thật):
// - GetItemDetailsList: SystemController.cs:99-106 OrganizeId
//   trắng → FAIL, SUCCESS Data=List<SysItemExtendVO> từ
//   SysConfigDmnService.cs:256-275 (.ToList().Adapt luôn List;
//   Items từng nhóm là .ToList() luôn, nhóm 0 mục là []).
// - GetMedicinePage: BaseDataController.cs:73-88 itemData null
//   → FAIL; SysMedicineService.cs:48,68-69 qua
//   BaseDmnService.GetPageList cs:208-213 rows=ToPageListAsync
//   luôn List (rỗng thật []+total 0).
// - Stock/query: StockController.cs:46-52 SUCCESS
//   data=StockQuery(...); DrugStorageApp.cs:170 yplist null/rỗng
//   → data null (rỗng thật, giữ fallback [] ở queryStock), còn
//   DTO có mặt thì drugStockInfos là List khởi tạo+AddRange
//   cs:171-182, không bao giờ null/thiếu.
describe('dot-2291 web-pds nullable residual fail-closed (partial-fix243)', () => {
  it('catalog: Data/groups/items đúng spec qua, [] thật giữ, null/thiếu/rác fail', () => {
    const groups = baseApiTypedRows(SysItemGroupSchema);
    expect(groups.parse([])).toEqual([]);
    expect(groups.parse([
      { type: 'XT_YP_TSSX', items: [{ name: 'Muc', code: '1', zt: '1' }] },
      { type: 'OrganizeType', items: [] },
      // field mục nullable/guard dot-2075 giữ nguyên
      { type: 'X', items: [{ name: null, code: null, zt: null }, {}] },
    ])).toHaveLength(3);
    for (const bad of [
      null, undefined, {}, 'x', 5, true,
      [{ type: 'X', items: null }],
      [{ type: 'X' }],
      [{ type: 'X', items: {} }],
      [{ type: 'X', items: [{ name: 'a' }, null] }],
      [{ items: [] }], [null], [5],
    ]) {
      expect(groups.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('MedicinePage rows: đúng spec + []/total 0 qua, rows null/thiếu/rác fail', () => {
    expect(MedicinePageDataSchema.parse({ rows: [], total: 0 }))
      .toEqual(expect.objectContaining({ rows: [], total: 0 }));
    // dot-2302 field-level: dòng thật đủ field bắt buộc; dòng
    // {}/thiếu field fail-closed (khóa ở dot2302).
    const medRow = {
      ypId: 822, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
      zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop',
      zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
    };
    expect(MedicinePageDataSchema.parse({
      rows: [medRow, { ...medRow, ypId: 823 }],
      total: 300,
    }).rows).toHaveLength(2);
    expect(MedicinePageDataSchema.safeParse({
      rows: [medRow, {}], total: 300,
    }).success).toBe(false);
    for (const bad of [
      { rows: null, total: 0 },
      { total: 0 },
      { rows: {}, total: 0 },
      { rows: 'x', total: 0 },
      { rows: [{ ypCode: 'A' }, null], total: 2 },
      { rows: [], total: -1 },
      null, undefined, [],
    ]) {
      expect(MedicinePageDataSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('Stock drugStockInfos: đúng spec + [] qua, field null/thiếu/rác fail (data null toàn phần là rỗng thật ở caller)', () => {
    expect(StockQueryDataSchema.parse({ drugStockInfos: [] }).drugStockInfos).toEqual([]);
    // dot-2319: dòng thật đủ field bắt buộc; {} lệch spec fail
    // (khóa đầy đủ ở dot2319-partial-fix271).
    const stockRow = {
      ypCode: 'A', ypmc: 'Thuoc A', lyyf: '00000018',
      lyyfmc: 'Kho 18', kscl: 0, djsl: 0, kysl: 10,
    };
    expect(StockQueryDataSchema.parse({
      drugStockInfos: [stockRow, { ...stockRow, ypCode: 'B', kysl: 0 }],
    }).drugStockInfos).toHaveLength(2);
    expect(StockQueryDataSchema.safeParse({
      drugStockInfos: [stockRow, {}],
    }).success).toBe(false);
    for (const bad of [
      { drugStockInfos: null },
      {},
      { drugStockInfos: {} },
      { drugStockInfos: [{ ypCode: 'A' }, null] },
      { drugStockInfos: [5] },
    ]) {
      expect(StockQueryDataSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('menu nullable->[] giữ nguyên (spec null là rỗng thật, không siết lây)', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.safeParse([null]).success).toBe(false);
  });

  it('source-lock: caller strict + guard Data null tường minh, Stock giữ fallback data null', () => {
    const catalog = readFileSync(join(process.cwd(), 'src/lib/catalog.ts'), 'utf8');
    expect(catalog).toContain('items: baseApiTypedRows(SysItemDetailSchema),');
    expect(catalog).toContain('baseApiTypedRows(SysItemGroupSchema),');
    expect(catalog).not.toContain('SysItemGroupSchema).nullable()');
    expect(catalog).not.toContain('SysItemDetailSchema).nullable()');
    expect(catalog).toContain("if (!rows) throw new Error('Dữ liệu từ điển");
    const pds = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(pds).toContain('drugStockInfos: typedRows(StockRowSchema)');
    expect(pds).toContain('rows: typedRows(MedicineSchema),');
    expect(pds).not.toContain('typedRows(StockRowSchema).nullable()');
    expect(pds).not.toContain('typedRows(MedicineSchema).nullable()');
    expect(pds).not.toContain('data.rows ?? []');
    // data null toàn phần của Stock/query là rỗng thật theo spec
    expect(pds).toContain('return data?.drugStockInfos ?? [];');
  });
});
