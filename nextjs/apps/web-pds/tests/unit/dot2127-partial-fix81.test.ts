import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockDeptRows, stockPageState } from '@/components/StockSearch';

// dot-2127 (partial-fix81): StockSearch total/page/rows/kho/counts
// trần còn sót mẫu medicinePageState dot-2105 + dept rows ?? []
// còn sót mẫu PharmacyDeptSearch dot-2066. Spec: DrugStockInfo
// kscl/djsl/kysl int; BFF paginateRows total/ceil/clamp,
// lowThreshold int 0..10000.
const row = (over: Record<string, unknown> = {}) => ({
  ypCode: '01002022',
  ypmc: 'Thuốc A',
  lyyf: '18',
  lyyfmc: 'Kho 18',
  kscl: 100,
  djsl: 5,
  kysl: 95,
  ypId: 980,
  ypgg: 'Hộp 10 vỉ',
  zxdw: 'viên',
  ycmc: 'Nhà máy',
  lsj: 1200.5,
  py: 'TA',
  ...over,
});
const page = (over: Record<string, unknown> = {}) => ({
  ok: true,
  rows: [row()],
  total: 31,
  page: 2,
  pageSize: 15,
  totalPages: 99,
  kho: { code: '18', name: 'Kho 18' },
  pharmacies: [{ code: '18', name: 'Kho 18' }],
  counts: { medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 },
  lowThreshold: 10,
  notes: ['Ghi chú tồn kho'],
  ...over,
});

describe('dot-2127 stockPageState (web-pds)', () => {
  it('payload thật giữ nguyên, totalPages suy từ total/pageSize BFF', () => {
    const st = stockPageState(page(), 2, 10);
    expect(st).toMatchObject({ total: 31, page: 2, pageSize: 15, totalPages: 3, lowThreshold: 10 });
    expect(st?.rows).toEqual([row()]);
    expect(st?.kho).toEqual({ code: '18', name: 'Kho 18' });
    expect(st?.counts).toEqual({ medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 });
  });

  it('payload không phải object / rows không phải mảng -> null (lỗi tường minh)', () => {
    for (const bad of [null, undefined, 5, 'x', [], { rows: null }, { rows: {} }, {}]) {
      expect(stockPageState(bad, 1, 10)).toBeNull();
    }
  });

  it('lọc dòng không-object, thiếu mã, lượng tồn không phải int an toàn (không bịa 0)', () => {
    const st = stockPageState(
      page({
        rows: [
          row(),
          null,
          5,
          [{ ypCode: 'x' }],
          row({ ypCode: { code: 'x' } }),
          row({ ypCode: '  ' }),
          row({ kscl: null }),
          row({ djsl: '5' }),
          row({ kysl: 1.5 }),
          row({ kscl: Number.POSITIVE_INFINITY }),
          row({ ypCode: 'B', kscl: -3, djsl: 0, kysl: -3 }),
        ],
        total: 2,
      }),
      1,
      10,
    );
    expect(st?.rows.map((r) => r.ypCode)).toEqual(['01002022', 'B']);
    expect(st?.rows[1]).toMatchObject({ kscl: -3, kysl: -3 });
  });

  it('field dòng lệch kiểu thành null/rỗng, không render object', () => {
    const st = stockPageState(
      page({
        rows: [row({ ypmc: { x: 1 }, ypId: ['980'], ypgg: true, lsj: '1200', py: Number.NaN })],
        total: 1,
      }),
      1,
      10,
    );
    expect(st?.rows[0]).toMatchObject({ ypmc: '', ypId: null, ypgg: null, lsj: null, py: null });
  });

  it('total Infinity/âm/lẻ/chuỗi lùi số dòng thật, khi đó tin totalPages thật', () => {
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '31', 1e21, null]) {
      expect(stockPageState(page({ total: bad, totalPages: 7 }), 1, 10)).toMatchObject({
        total: 1,
        totalPages: 7,
      });
    }
    // total thật nhỏ hơn số dòng đã nhận -> nâng theo dòng thật.
    expect(stockPageState(page({ total: 0 }), 1, 10)?.total).toBe(1);
    // page vượt totalPages bị kẹp; page hỏng lùi trang đã xin.
    expect(stockPageState(page({ page: 99 }), 99, 10)?.page).toBe(3);
    expect(stockPageState(page({ page: '2' }), 2, 10)?.page).toBe(2);
    expect(stockPageState(page({ pageSize: 0, total: 31 }), 1, 10)).toMatchObject({
      pageSize: 15,
      totalPages: 3,
    });
  });

  it('kho/counts lệch kiểu fail-closed (dot-2154); lowThreshold lệch lùi ngưỡng đã xin', () => {
    // dot-2152: pharmacies/notes lệch shape fail-closed null
    // (test dot2152-partial-fix106), không còn lọc rác thành rỗng.
    // dot-2154: kho/counts lệch shape cũng fail-closed null
    // (test dot2154-partial-fix108), không còn kho rỗng/counts 0 giả.
    expect(stockPageState(page({ kho: null }), 1, 10)).toBeNull();
    expect(
      stockPageState(
        page({
          counts: { medicinesTotal: '300', stockRows: -1, low: 1.5, zero: Number.POSITIVE_INFINITY },
        }),
        1,
        10,
      ),
    ).toBeNull();
    const st = stockPageState(
      page({
        pharmacies: [{ code: ' 19 ', name: ' Kho 19 ' }],
        lowThreshold: 20000,
        notes: [' Ghi chú '],
      }),
      1,
      25,
    );
    expect(st?.kho).toEqual({ code: '18', name: 'Kho 18' });
    expect(st?.pharmacies).toEqual([{ code: '19', name: 'Kho 19' }]);
    expect(st?.counts).toEqual({ medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 });
    expect(st?.lowThreshold).toBe(25);
    expect(st?.notes).toEqual(['Ghi chú']);
    expect(stockPageState(page({ lowThreshold: '10' }), 1, 'x')?.lowThreshold).toBe(10);
  });
});

describe('dot-2127 stockDeptRows (web-pds)', () => {
  it('rows không phải mảng/phần tử rác -> null (dot-2153); dòng object chuẩn hoá field', () => {
    // dot-2153: kỳ vọng cũ (rỗng/lọc bỏ) là rỗng giả — nay fail-closed.
    expect(stockDeptRows(null)).toBeNull();
    expect(stockDeptRows({ rows: [] })).toBeNull();
    expect(stockDeptRows([null, 'x', { yfbmCode: 'NT01' }])).toBeNull();
    expect(stockDeptRows([])).toEqual([]);
    expect(
      stockDeptRows([
        {
          yfbmId: '7',
          yfbmmc: ' Nhà thuốc A ',
          yfbmCode: 'NT01',
          mzzybz: '1',
          yjbmjb: 2,
          ksCode: { x: 1 },
          zt: 1,
        },
        { yfbmId: ['7'], yjbmjb: 1.5, zt: true },
      ]),
    ).toEqual([
      {
        yfbmId: 7,
        yfbmmc: 'Nhà thuốc A',
        yfbmCode: 'NT01',
        mzzybz: '1',
        yjbmjb: 2,
        ksCode: null,
        zt: '1',
      },
      {
        yfbmId: null,
        yfbmmc: null,
        yfbmCode: null,
        mzzybz: null,
        yjbmjb: null,
        ksCode: null,
        zt: null,
      },
    ]);
  });

  it('không còn cast trần / rows ?? [] trong StockSearch (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/StockSearch.tsx'), 'utf8');
    expect(src).toContain('stockPageState(json, p, th)');
    expect(src).toContain('stockDeptRows(json.rows)');
    expect(src).not.toContain('setData(json as');
    expect(src).not.toContain('setDepts(json.rows');
  });
});
