import { describe, expect, it } from 'vitest';
import { BasePagedSchema } from '@/lib/base-api';
import {
  isConsistentPagedCounts,
  normalizePageParams,
} from '@/lib/pagination';
import { userOptionsFromPaged } from '@/app/to-chuc/nguoi-dung/user-relations';
import { staffOptionsFromPaged } from '@/app/to-chuc/nhan-vien/staff-relations';

/**
 * dot-2533 (review78 X-12): jqGrid page/rows — total/records/page
 * nhất quán fail-closed. Gốc: Pagination.total = ceil(records/rows)
 * (records=0 -> 0), Page() ép page>=1, rows/trang 1..500 (mặc định
 * 15), Paged() trả đúng slice OFFSET/FETCH của trang, EmptyPaged
 * {rows:[],total:0,page:trang yêu cầu,records:0}. Trước đây schema
 * chỉ chặn records<rows.length + records=0<=>total=0 nên total giả
 * (total>records, total nhỏ hơn ceil(records/500)), slice >500,
 * dòng thật ở trang vượt cuối, trang trong total mà rỗng đều lọt.
 */
const rowsOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1 }));

describe('dot2533 BasePagedSchema total/records/page nhất quán', () => {
  it('trang thật hợp lệ giữ nguyên (kể cả vượt cuối + rỗng 0/0)', () => {
    expect(
      BasePagedSchema.parse({ rows: rowsOf(10), total: 5, page: 2, records: 41 }),
    ).toEqual({ rows: rowsOf(10), total: 5, page: 2, records: 41 });
    expect(
      BasePagedSchema.parse({ rows: [], total: 2, page: 5, records: 41 }),
    ).toEqual({ rows: [], total: 2, page: 5, records: 41 });
    expect(
      BasePagedSchema.parse({ rows: [], total: 0, page: 3, records: 0 }),
    ).toEqual({ rows: [], total: 0, page: 3, records: 0 });
    // Demo select rows=500: 8 bản ghi, total=1.
    expect(
      BasePagedSchema.parse({ rows: rowsOf(8), total: 1, page: 1, records: 8 })
        .records,
    ).toBe(8);
    // Mảng trần là danh sách đầy đủ, không phải slice Page() 500.
    expect(BasePagedSchema.parse(rowsOf(501)).records).toBe(501);
  });

  it('total giả -> lỗi, không hiển thị tổng trang bịa', () => {
    // total > records: rows/trang >= 1 nên ceil(records/rows) <= records.
    expect(() =>
      BasePagedSchema.parse({ rows: rowsOf(1), total: 999, page: 1, records: 5 }),
    ).toThrow();
    // total < ceil(records/500): rows/trang tối đa 500.
    expect(() =>
      BasePagedSchema.parse({ rows: rowsOf(500), total: 2, page: 1, records: 1001 }),
    ).toThrow();
  });

  it('slice/ trang mâu thuẫn -> lỗi', () => {
    // Slice một trang không vượt 500 dòng (Page() cap).
    expect(() =>
      BasePagedSchema.parse({ rows: rowsOf(501), total: 2, page: 1, records: 501 }),
    ).toThrow();
    // Trang vượt cuối phải rỗng.
    expect(() =>
      BasePagedSchema.parse({ rows: rowsOf(1), total: 2, page: 5, records: 41 }),
    ).toThrow();
    // Trang trong total, records>0 mà rỗng là trang giả.
    expect(() =>
      BasePagedSchema.parse({ rows: [], total: 5, page: 2, records: 41 }),
    ).toThrow();
    // Còn trang sau (page<total) thì records phải lớn hơn dòng trang này.
    expect(() =>
      BasePagedSchema.parse({ rows: rowsOf(5), total: 3, page: 1, records: 5 }),
    ).toThrow();
  });

  it('isConsistentPagedCounts dùng chung cho helper client', () => {
    expect(isConsistentPagedCounts(10, 5, 2, 41)).toBe(true);
    expect(isConsistentPagedCounts(1, 999, 1, 5)).toBe(false);
    expect(isConsistentPagedCounts(0, 0, 3, 0)).toBe(true);
    expect(isConsistentPagedCounts(1, 0, 1, 0)).toBe(false);
  });

  it('select người dùng/nhân viên chặn total giả như schema', () => {
    const userRow = { Id: 1, Account: 'a', gh: 'g1', Name: 'A' };
    expect(() =>
      userOptionsFromPaged({ rows: [userRow], total: 999, page: 1, records: 5 }),
    ).toThrow();
    expect(
      userOptionsFromPaged({ rows: [userRow], total: 1, page: 1, records: 1 })
        .records,
    ).toBe(1);
    const staffRow = { Id: 1, gh: 'g1', Name: 'A' };
    expect(() =>
      staffOptionsFromPaged({ rows: [staffRow], total: 999, page: 1, records: 5 }),
    ).toThrow();
    expect(
      staffOptionsFromPaged({ rows: [staffRow], total: 1, page: 1, records: 1 })
        .records,
    ).toBe(1);
  });
});

describe('dot2533 normalizePageParams mirror Page() gốc', () => {
  it('chuỗi/số hợp lệ giữ nguyên, lẻ cắt phần nguyên', () => {
    expect(normalizePageParams({ page: '2', rows: '15' })).toEqual({
      page: 2,
      rows: 15,
    });
    expect(normalizePageParams({ page: 3.9, rows: 10.2 })).toEqual({
      page: 3,
      rows: 10,
    });
  });

  it('hỏng/âm/0 -> mặc định gốc page=1 rows=15 (không lệch 20)', () => {
    expect(normalizePageParams({ page: 'abc', rows: '' })).toEqual({
      page: 1,
      rows: 15,
    });
    expect(normalizePageParams({ page: -5, rows: 0 })).toEqual({
      page: 1,
      rows: 15,
    });
    expect(normalizePageParams({ page: Number.NaN, rows: Infinity })).toEqual({
      page: 1,
      rows: 15,
    });
  });

  it('cap rows=500 như Page(), page không tràn int32 backend', () => {
    expect(normalizePageParams({ page: '1e21', rows: '10000' })).toEqual({
      page: 2147483647,
      rows: 500,
    });
  });

  it('thiếu key/kiểu khác giữ nguyên payload, không tự chèn mặc định', () => {
    const payload: Record<string, unknown> = { keyword: 'x', rows: [1, 2] };
    expect(normalizePageParams(payload)).toBe(payload);
    expect(payload).toEqual({ keyword: 'x', rows: [1, 2] });
  });
});
