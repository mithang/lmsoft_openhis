import { describe, expect, it, vi } from 'vitest';
import {
  fetchStaffOptions,
  staffOptionsFromPaged,
  type StaffRelationsFetch,
} from '@/app/to-chuc/nhan-vien/staff-relations';

/**
 * dot-2408 (verify386): select nhân viên rỗng/disabled trên dữ liệu
 * thật — staffOptionsFromPaged đọc `total` như tổng bản ghi, trong
 * khi HOSP.API Paged() trả đúng spec Pagination gốc
 * (NewtouchHIS.Lib.Base Pagination.cs): `records` = tổng số bản
 * ghi, `total` = tổng số trang = ceil(records/rows), records=0 <=>
 * total=0. Demo 14 nhân viên, fetch rows=500 trang 1 ->
 * {rows:[14 dòng], total:1, page:1, records:14}; code cũ kiểm
 * total(1) < rows.length(14) -> ném MALFORMED -> UI khóa select ở
 * placeholder "Vui lòng chọn một bản ghi". Cùng spec BasePagedSchema
 * (src/lib/base-api.ts): records nguyên an toàn >= rows.length,
 * total nguyên an toàn, page nguyên >= 1, chuỗi/lẻ/âm/thiếu đều
 * fail-closed. Test fixture thuần — không login, không ghi DB.
 */

const staffRow = (i: number) => ({
  Id: `staff-${i}`,
  gh: String(i).padStart(4, '0'),
  Name: `Nhân viên ${i}`,
  DepartmentCode: 'K01',
  DepartmentName: 'Khoa Nội',
});

const demoRows = Array.from({ length: 14 }, (_, i) => staffRow(i + 1));

describe('dot-2408 staffOptionsFromPaged đúng spec Paged() records/total', () => {
  it('demo thật: 14 dòng rows=500 -> total=1 trang, records=14 bản ghi', () => {
    const out = staffOptionsFromPaged({
      rows: demoRows,
      total: 1,
      page: 1,
      records: 14,
    });
    expect(out.records).toBe(14);
    expect(out.options).toHaveLength(14);
    expect(out.options[0]).toEqual({
      id: 'staff-1',
      gh: '0001',
      name: 'Nhân viên 1',
      departmentCode: 'K01',
      departmentName: 'Khoa Nội',
    });
    expect(out.options[13]?.id).toBe('staff-14');
  });

  it('records > số dòng trang đầu: records là tổng để UI cảnh báo cắt danh sách', () => {
    const out = staffOptionsFromPaged({
      rows: [staffRow(1), staffRow(2)],
      total: 2,
      page: 1,
      records: 600,
    });
    expect(out.records).toBe(600);
    expect(out.options).toHaveLength(2);
  });

  it('rỗng thật: rows=[] total=0 page=1 records=0 hợp lệ', () => {
    expect(
      staffOptionsFromPaged({ rows: [], total: 0, page: 1, records: 0 }),
    ).toEqual({ options: [], records: 0 });
  });

  it('fail-closed: records/total/page lệch spec Paged() không thành rỗng giả', () => {
    for (const bad of [
      { rows: demoRows, total: 1, page: 1 }, // thiếu records
      { rows: demoRows, total: 1, page: 1, records: 13 }, // records < rows.length
      { rows: demoRows, total: 0, page: 1, records: 14 }, // total=0 cạnh records>0
      { rows: [], total: 1, page: 1, records: 0 }, // total>0 cạnh records=0
      { rows: demoRows, total: 1, page: 1, records: '14' }, // chuỗi, BFF schema số
      { rows: demoRows, total: '1', page: 1, records: 14 },
      { rows: demoRows, total: 1, page: 1, records: 14.5 },
      { rows: demoRows, total: 1, page: 1, records: -14 },
      { rows: demoRows, total: -1, page: 1, records: 14 },
      { rows: demoRows, total: 1, page: 0, records: 14 },
      { rows: demoRows, total: 1, records: 14 }, // thiếu page
      { rows: [{ Name: 'Không Id' }], total: 1, page: 1, records: 1 },
    ]) {
      expect(() => staffOptionsFromPaged(bad)).toThrow(/không đúng định dạng/);
    }
  });

  it('fetchStaffOptions qua BFF: payload demo 14 dòng nạp đủ option cho select', async () => {
    const fn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        data: { rows: demoRows, total: 1, page: 1, records: 14 },
      }),
    })) as unknown as StaffRelationsFetch & ReturnType<typeof vi.fn>;
    const out = await fetchStaffOptions(fn);
    expect(String(fn.mock.calls[0][0])).toContain('action=Staff_GetGridJson');
    expect(String(fn.mock.calls[0][0])).toContain('rows=500');
    expect(out.records).toBe(14);
    expect(out.options).toHaveLength(14);
  });
});
