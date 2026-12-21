import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parityTotalOf } from '@/components/MrmsParity';

/**
 * dot-2176 partial-fix129 (web-mrms, verify169): parityTotalOf bỏ
 * Math.max/fallback dot-2108, fail-closed theo spec MRMS.API
 * ParityDtos.ParityPaging + Pagination.cs; BFF /api/mrms/parity chỉ
 * passthrough data (stripSensitive) nên kiểu int giữ nguyên JSON
 * number, không có records chuỗi.
 * - PageResult: records int tổng bản ghi (ToPageList ref total),
 *   total = số trang. records hỏng/thiếu/chuỗi/< dòng trang -> lỗi.
 * - Grid1 (Zd/Op/ZdList/SSList, gốc Web records=1): placeholder,
 *   tổng = dòng thật, rỗng 0 (trước tổng giả 1). Lệch chữ ký -> lỗi.
 * - Mảng trần/object đơn: tổng = dòng thật; null object đơn = 0.
 * - Dòng rác bị parityRowsOf lọc lặng (raw dài hơn rows) -> lỗi.
 */
const PAGED = '/api/MainRecord/GetGridList';
const GRID1 = [
  '/api/MainRecord/GetZdGridList',
  '/api/MainRecord/GetOpGridList',
  '/api/PatientHistory/GetPagintionZdList',
  '/api/PatientHistory/GetPagintionSSList',
];

describe('dot-2176 web-mrms parityTotalOf fail-closed', () => {
  it('PageResult: records hợp lệ nguyên vẹn kể cả trang cuối/rỗng thật', () => {
    expect(parityTotalOf({ rows: [{}, {}], records: 42, total: 3, page: 1 }, [{}, {}], PAGED)).toBe(42);
    expect(parityTotalOf({ rows: [{}], records: 21, total: 2, page: 2 }, [{}], PAGED)).toBe(21);
    expect(parityTotalOf({ rows: [], records: 0, total: 0, page: 1 }, [], PAGED)).toBe(0);
    // Trang vượt cuối: rows rỗng, records vẫn tổng thật.
    expect(parityTotalOf({ rows: [], records: 5, total: 1, page: 9 }, [], PAGED)).toBe(5);
  });

  it('PageResult: records lệch spec -> lỗi tường minh, không Math.max/total fallback', () => {
    for (const bad of ['42', 2.5, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e21, null, undefined, {}, []]) {
      expect(() => parityTotalOf({ rows: [{}], records: bad, total: 9, page: 1 }, [{}], PAGED)).toThrow('tổng số dòng');
    }
    // records thật nhỏ hơn dòng hiện (2 cạnh 3) trước đây Math.max
    // nâng thành 3 giả; total=9 (số trang) không cứu records hỏng.
    expect(() => parityTotalOf({ rows: [{}, {}, {}], records: 2, total: 1, page: 1 }, [{}, {}, {}], PAGED)).toThrow('tổng số dòng');
    expect(() => parityTotalOf({ rows: [{}], total: 9, page: 1 }, [{}], PAGED)).toThrow('tổng số dòng');
  });

  it('Grid1: records=1 placeholder -> tổng dòng thật, rỗng 0, lệch chữ ký lỗi', () => {
    for (const ep of GRID1) {
      expect(parityTotalOf({ rows: [], records: 1, total: 1, page: 1 }, [], ep)).toBe(0);
      expect(parityTotalOf({ rows: [{}, {}, {}], records: 1, total: 1, page: 1 }, [{}, {}, {}], ep)).toBe(3);
      expect(() => parityTotalOf({ rows: [{}], records: 5, total: 1, page: 1 }, [{}], ep)).toThrow('tổng số dòng');
      expect(() => parityTotalOf([{ a: 1 }], [{ a: 1 }], ep)).toThrow('dòng dữ liệu');
      expect(() => parityTotalOf(null, [], ep)).toThrow('dòng dữ liệu');
    }
  });

  it('mảng trần/object đơn: tổng dòng thật, rỗng thật giữ, hình dạng lạ lỗi', () => {
    expect(parityTotalOf([], [], '/api/MrFeeItem/getFeeTree')).toBe(0);
    expect(parityTotalOf([{ a: 1 }, { b: 2 }], [{ a: 1 }, { b: 2 }], '/api/Common/GetDepartment')).toBe(2);
    expect(parityTotalOf({ Id: 'x', XM: 'A' }, [{}], '/api/MainRecord/GetFormJson')).toBe(1);
    expect(parityTotalOf({}, [], '/api/MainRecord/GetFormJsonFee')).toBe(0);
    expect(parityTotalOf(null, [], '/api/MainRecord/GetFormJson')).toBe(0);
    expect(parityTotalOf({ xmldata: null, record: {} }, [], '/api/Record/LoadMedicalRecordHtml')).toBe(0);
    // Object đơn mang rows/records/total là lệch contract BasyVO.
    expect(() => parityTotalOf({ rows: [{}], records: 1 }, [{}], '/api/MainRecord/GetFormJson')).toThrow('dòng dữ liệu');
    expect(() => parityTotalOf('text', [], '/api/MainRecord/GetFormJson')).toThrow('dòng dữ liệu');
    // Endpoint lưới trả object message/scalar/null không thành rỗng giả.
    expect(() => parityTotalOf({ message: 'ok' }, [], PAGED)).toThrow('dòng dữ liệu');
    expect(() => parityTotalOf('text', [], PAGED)).toThrow('dòng dữ liệu');
    expect(() => parityTotalOf({ rows: 'x', records: 1 }, [], PAGED)).toThrow('dòng dữ liệu');
  });

  it('dòng không-object bị lọc lặng -> lỗi cả mảng trần lẫn {rows}', () => {
    expect(() => parityTotalOf([{ a: 1 }, null, 'x'], [{ a: 1 }], '/api/MrFeeRel/GetFeeSel')).toThrow('dòng dữ liệu');
    expect(() => parityTotalOf({ rows: [{ a: 1 }, 5], records: 2, total: 1, page: 1 }, [{ a: 1 }], PAGED)).toThrow('dòng dữ liệu');
    expect(() => parityTotalOf({ rows: [null], records: 1, total: 1, page: 1 }, [], GRID1[0])).toThrow('dòng dữ liệu');
  });

  it('ParityGrid: truyền endpoint, lỗi xóa tổng cũ, không còn Math.max tổng', () => {
    const s = readFileSync(join(process.cwd(), 'src/components/MrmsParity.tsx'), 'utf8');
    expect(s).toContain('parityTotalOf(data, r, props.endpoint)');
    expect(s).toContain('setRows([]); setTotal(0);');
    expect(s).not.toContain('Math.max(total, rows.length)');
    expect(s).not.toContain('safeCount(d.records) ?? safeCount(d.total)');
  });
});
