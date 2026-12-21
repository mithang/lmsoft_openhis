import { describe, expect, it } from 'vitest';
import {
  filterStockRows,
  joinStockWithMedicines,
  paginateRows,
  type EnrichedStockRow,
  type Medicine,
  type StockRow,
} from '@/lib/pds-api';

/**
 * Unit dot-73 #82: join tồn kho + danh mục, lọc từ khóa/sắp hết, phân trang.
 * Fixture = dòng THẬT đã probe live PDS.API 5337 + 8016 ngày 2026-12-12/13
 * (/tmp/dot73-probe/ep1-stock-18.json, ep11-medlist.json, ep12-batch18.json):
 * - "Hong hoa" ypCode 01002022, kho 00000018, kscl 0, djsl 10, kysl 990.
 * - "Tan lang" 01002059, kysl 1000, djsl 0.
 * - Kho 00000021 trả cùng thuốc với kysl 0 (ep10).
 * - Medlist: Aspirin ypId 822, ypCode "00001904-1", zxdw "vien".
 */

function stockRow(ypCode: string, ypmc: string, kysl: number, djsl = 0, kscl = 0): StockRow {
  return { ypCode, ypmc, lyyf: '00000018', lyyfmc: 'Nha thuoc Y hoc co truyen', kscl, djsl, kysl };
}

function medicine(ypId: number, ypCode: string, ypmc: string, py = '', zxdw = 'vien'): Medicine {
  return {
    ypId, ypCode, ypmc, py: py || 'py', ypgg: '100mg*30vien', zxdw,
    ycmc: 'Nha san xuat', lsj: 6.968, djdw: 'hop', bzs: 1,
    bzdw: 'hop', zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
  };
}

const REAL_STOCK: StockRow[] = [
  stockRow('01002022', 'Hong hoa', 990, 10),
  stockRow('01002061', 'Sao kho hanh nhan', 990, 10),
  stockRow('01002059', 'Tan lang', 1000),
  stockRow('01002137', 'Dinh lich tu', 1000),
  stockRow('01001966', 'Nung mau le', 1000),
];

const REAL_MEDICINES: Medicine[] = [
  medicine(980, '01002022', 'Hong hoa', 'hh'),
  medicine(981, '01002061', 'Sao kho hanh nhan', 'skhn'),
  medicine(982, '01002059', 'Tan lang', 'tl'),
];

describe('joinStockWithMedicines (dot-73 #82)', () => {
  it('join đúng ypId/đơn vị/quy cách theo ypCode, giữ số tồn gốc', () => {
    const joined = joinStockWithMedicines(REAL_STOCK, REAL_MEDICINES);
    expect(joined).toHaveLength(5);
    const hongHoa = joined.find((r) => r.ypCode === '01002022');
    expect(hongHoa).toMatchObject({ ypmc: 'Hong hoa', ypId: 980, zxdw: 'vien', kysl: 990, djsl: 10, kscl: 0 });
  });

  it('thuốc không có trong danh mục giữ ypId null, không rớt dòng', () => {
    const joined = joinStockWithMedicines(REAL_STOCK, REAL_MEDICINES);
    const dinhLich = joined.find((r) => r.ypCode === '01002137');
    expect(dinhLich).toMatchObject({ ypId: null, ypmc: 'Dinh lich tu', kysl: 1000 });
  });

  it('lyyfmc null (LEFT JOIN dược tắt) thành chuỗi rỗng, số 0 thật giữ (dot-2319)', () => {
    const joined = joinStockWithMedicines(
      [{ ypCode: 'X', ypmc: 'Thuoc X', lyyf: '00000018', lyyfmc: null, kscl: 0, djsl: 0, kysl: 0 }],
      [],
    );
    expect(joined[0]).toMatchObject({ lyyfmc: '', kscl: 0, djsl: 0, kysl: 0 });
  });
});

function enriched(ypCode: string, ypmc: string, kysl: number, py = ''): EnrichedStockRow {
  return {
    ypCode,
    ypmc,
    lyyf: '00000018',
    lyyfmc: 'Nha thuoc Y hoc co truyen',
    kscl: 0,
    djsl: 0,
    kysl,
    ypId: 1,
    ypgg: null,
    zxdw: 'vien',
    ycmc: null,
    lsj: null,
    py,
  };
}

describe('filterStockRows (dot-73 #82)', () => {
  const rows = [
    enriched('01002022', 'Hong hoa', 990, 'hh'),
    enriched('01002059', 'Tan lang', 1000, 'tl'),
    enriched('01001940', 'Kinh gioi than', 0, 'kj'),
    enriched('01001941', 'Dai phuc bi', 5, 'dpb'),
  ];

  it('từ khóa khớp tên không phân biệt hoa/thường', () => {
    expect(filterStockRows(rows, 'hong hoa', false, 10)).toHaveLength(1);
    expect(filterStockRows(rows, 'HONG', false, 10)[0].ypCode).toBe('01002022');
  });

  it('từ khóa khớp mã thuốc và mã PY', () => {
    expect(filterStockRows(rows, '01002059', false, 10)).toHaveLength(1);
    expect(filterStockRows(rows, 'kj', false, 10)).toHaveLength(1);
  });

  it('lowOnly giữ đúng thuốc kysl <= ngưỡng (bao gồm 0)', () => {
    const low = filterStockRows(rows, '', true, 10);
    expect(low.map((r) => r.ypCode).sort()).toEqual(['01001940', '01001941']);
  });

  it('lowOnly + từ khóa kết hợp (AND)', () => {
    expect(filterStockRows(rows, 'kinh', true, 10)).toHaveLength(1);
    expect(filterStockRows(rows, 'hong', true, 10)).toHaveLength(0);
  });
});

describe('paginateRows (dot-73 #82)', () => {
  it('cắt đúng trang, kẹp trang vượt quá về trang cuối', () => {
    const rows = Array.from({ length: 216 }, (_, i) => i);
    const p1 = paginateRows(rows, 1, 15);
    expect(p1.rows).toHaveLength(15);
    expect(p1.total).toBe(216);
    expect(p1.totalPages).toBe(15);
    const pLast = paginateRows(rows, 99, 15);
    expect(pLast.page).toBe(15);
    expect(pLast.rows).toHaveLength(6);
  });
});
