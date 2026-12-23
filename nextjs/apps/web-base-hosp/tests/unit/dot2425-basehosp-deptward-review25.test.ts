import { describe, expect, it, vi } from 'vitest';
import {
  deptOptionsFromRows,
  fetchDepartments,
  type DeptWardFetch,
} from '@/app/to-chuc/khoa-phong/dept-ward';

/**
 * dot-2425 (review vòng 25, A058/A060/A062 + cụm Department/Ward):
 * gốc Department/Index lưới GetTreeGridJson =
 * SysOrganizeDmnService.GetListByOrg (KHÔNG lọc zt) và btn_wards chọn
 * bất kỳ dòng nào trên lưới (kể cả khoa zt='0' ngừng hiệu lực) rồi mở
 * WardInfo?keyValue=Id; lưới hiện Tên + Mã để phân biệt khoa trùng tên.
 * Next dot-2392 nạp dropdown khoa bằng Department_GetTreeSelectJson
 * (GetValidListByOrg, chỉ zt='1', Node chỉ id/text) nên khoa ngừng
 * hiệu lực không chọn được để gỡ/gắn khu bệnh, khoa trùng tên không
 * phân biệt được mã -> nguy cơ gắn khu nhầm khoa.
 * Fix: nạp đúng nguồn lưới gốc Department_GetTreeGridJson (BFF kind
 * 'paged' -> {rows,total,page,records}, dòng TreeRow entity
 * Id/Name/Code/zt), nhãn kèm mã + dấu ngừng hiệu lực, fail-closed
 * khi rows/records lệch (danh sách thiếu lặng).
 * Test mock fetch/fixture thuần — không login, không ghi DB thật.
 */

function mockFetch(body: unknown, ok = true, status = 200) {
  const fn = vi.fn(async () => ({
    ok,
    status,
    json: async () => body,
  }));
  return fn as unknown as DeptWardFetch & ReturnType<typeof vi.fn>;
}

const gridRow = (Id: string, Name: string, Code: string, zt: string) => ({
  Id,
  Name,
  Code,
  zt,
  id: Id,
  parentId: null,
});

describe('dot-2425 deptOptionsFromRows từ lưới gốc GetTreeGridJson', () => {
  it('gồm khoa ngừng hiệu lực zt=0, nhãn kèm mã + dấu ngừng, trùng tên phân biệt được', () => {
    expect(
      deptOptionsFromRows({
        rows: [
          gridRow('dept-1', 'Khoa Nội', 'KN01', '1'),
          gridRow('dept-2', 'Khoa Nội', 'KN02', '0'),
          gridRow('dept-3', '', 'KN03', '1'),
        ],
        total: 3,
        page: 1,
        records: 3,
      }),
    ).toEqual([
      { id: 'dept-1', name: 'Khoa Nội (KN01)' },
      { id: 'dept-2', name: 'Khoa Nội (KN02) — ngừng hiệu lực' },
      { id: 'dept-3', name: 'dept-3 (KN03)' },
    ]);
  });

  it('trùng Id giữ dòng đầu như lưới chọn 1 dòng gốc', () => {
    expect(
      deptOptionsFromRows({
        rows: [gridRow('dept-1', 'Khoa Nội', 'KN01', '1'), gridRow('dept-1', 'Trùng', 'KN99', '1')],
        total: 2,
        page: 1,
        records: 2,
      }),
    ).toEqual([{ id: 'dept-1', name: 'Khoa Nội (KN01)' }]);
  });

  it('fail-closed: data hỏng / records > rows (thiếu lặng) / dòng thiếu Id đều ném', () => {
    for (const bad of [
      null,
      undefined,
      {},
      { rows: 'dept-1', total: 1, page: 1, records: 1 },
      { rows: [gridRow('dept-1', 'Khoa Nội', 'KN01', '1')], total: 2, page: 1, records: 2 },
      { rows: [{ Name: 'Khoa Nội', Code: 'KN01', zt: '1' }], total: 1, page: 1, records: 1 },
      { rows: [null], total: 1, page: 1, records: 1 },
      // Node shape của GetTreeSelectJson cũ không còn là nguồn hợp lệ.
      [{ id: 'dept-1', text: 'Khoa Nội', value: 'dept-1' }],
    ]) {
      expect(() => deptOptionsFromRows(bad)).toThrow();
    }
  });

  it('danh sách khoa rỗng thật (records=0) giữ nguyên rỗng', () => {
    expect(deptOptionsFromRows({ rows: [], total: 0, page: 1, records: 0 })).toEqual([]);
  });
});

describe('dot-2425 fetchDepartments gọi đúng action lưới gốc', () => {
  it('Department_GetTreeGridJson, không còn GetTreeSelectJson chỉ-khoa-hiệu-lực', async () => {
    const fn = mockFetch({
      ok: true,
      data: {
        rows: [gridRow('dept-2', 'Khoa Nội', 'KN02', '0')],
        total: 1,
        page: 1,
        records: 1,
      },
    });
    await expect(fetchDepartments(fn)).resolves.toEqual([
      { id: 'dept-2', name: 'Khoa Nội (KN02) — ngừng hiệu lực' },
    ]);
    const url = String(fn.mock.calls[0][0]);
    expect(url).toContain('action=Department_GetTreeGridJson');
    expect(url).not.toContain('GetTreeSelectJson');
  });
});
