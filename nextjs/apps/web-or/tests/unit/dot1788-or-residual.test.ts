import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterDrugUsage,
  filterJoinedFormulations,
  joinFormulationUsage,
} from '@/lib/drug-usage-dict';
import { buildChargeItemPageQuery, pageOffset, toCatalogPage } from '@/lib/manage-api';
import { departmentOptionsFromRows } from '@/lib/or-lookup';
import { countDistinctPeople, filterStaff, type StaffRow } from '@/lib/staff';

/**
 * dot-1788 OR residual (stacked dot-1776 c0d087477, base V2.2
 * 544f734ca; đọc dot-1776-report + dot-1768-verify PASS tĩnh,
 * dot-1776-verify PASS tĩnh xuất hiện trước commit, không fix-forward bắt buộc; residual tùy chọn departmentOptionsFromRows của verify sửa ở vòng này). FE/BFF tĩnh, không
 * backend: tìm kiếm staff/drug-usage chưa bỏ dấu như workspaceOf
 * dot-1776, join yfCode + đếm người + dropdown khoa còn phân biệt
 * hoa-thường/khoảng trắng mã, manage-api page/pageSize/total runtime
 * NaN/lẻ/>100 lọt offset/limit/totalPages. Không chạm
 * users.ts/or-api.ts (union merge-tree), Shell/HO71/allowlist/backend,
 * svcOrganizeId fallback/Lưu mẫu phí/BedCode, không probe
 * GetNewFieldUniqueValueDB; languageTypeLabel('EN') giữ chưa xác minh
 * theo khóa dot-1497.
 */

const staff = (code: string | null, name: string | null, position: string | null): StaffRow => ({
  code, name, position, title: null, deptRole: null, hisCode: code, phone: null,
});

describe('dot-1788 OR residual', () => {
  it('filterStaff bỏ dấu hai chiều; countDistinctPeople gộp mã hoa-thường/khoảng trắng', () => {
    const rows = [
      staff('BS01', 'Nguyễn Văn Đức', 'Bác sĩ phẫu thuật'),
      staff('bs01', 'Nguyen Van Duc', 'Bac si phau thuat'),
      staff(' DD02 ', 'Trần Thị Hoa', 'Điều dưỡng'),
      staff(null, 'Không mã', null),
      staff('   ', 'Mã trắng', null),
    ];
    expect(filterStaff(rows, 'nguyen van duc')).toHaveLength(2);
    expect(filterStaff(rows, 'BÁC SĨ')).toHaveLength(2);
    expect(filterStaff(rows, 'dieu duong')).toHaveLength(1);
    expect(filterStaff(rows, 'ĐIỀU DƯỠNG')).toHaveLength(1);
    expect(filterStaff(rows, 'khong-co')).toHaveLength(0);
    expect(countDistinctPeople(rows)).toBe(2);
    expect(countDistinctPeople([])).toBe(0);
  });

  it('filterDrugUsage/filterJoined bỏ dấu; join yfCode không phân biệt hoa-thường, giữ mục đầu', () => {
    const usages = [
      { yfCode: 'U1', yfmc: 'Uống sau ăn', py: 'usa', yplx: '1' },
      { yfCode: 'u1', yfmc: 'Bản trùng sau', py: null, yplx: '2' },
      { yfCode: 'T2', yfmc: 'Tiêm tĩnh mạch', py: null, yplx: '1' },
    ] as never[];
    expect(filterDrugUsage(usages, 'uong sau an', '')).toHaveLength(1);
    expect(filterDrugUsage(usages, 'TIÊM TĨNH', '')).toHaveLength(1);
    const joined = joinFormulationUsage(
      [{ jxCode: 'J1', yfCode: 'u1,t2', zt: '1' }] as never[],
      usages,
    );
    expect(joined[0].yfNames).toEqual(['Uống sau ăn', 'Tiêm tĩnh mạch']);
    expect(filterJoinedFormulations(joined, 'uong sau', '')).toHaveLength(1);
    expect(filterJoinedFormulations(joined, 'TIÊM', '')).toHaveLength(1);
  });

  it('departmentOptionsFromRows trim + gộp mã khoa hoa-thường, tên thật đầu thắng', () => {
    const opts = departmentOptionsFromRows([
      { departmentCode: ' KS01 ', departmentName: '   ' },
      { departmentCode: 'ks01', departmentName: 'Khoa Ngoại' },
      { departmentCode: 'KS01', departmentName: 'Tên sau không thắng' },
      { departmentCode: 'K02', departmentName: null },
    ]);
    expect(opts).toContainEqual({ code: 'KS01', name: 'Khoa Ngoại' });
    expect(opts).toContainEqual({ code: 'K02', name: '' });
    expect(opts).toHaveLength(2);
  });

  it('manage-api page/pageSize/total runtime chuẩn hóa, giá trị thật nguyên', () => {
    expect(pageOffset(3, 5)).toBe(10);
    expect(pageOffset(Number.NaN, 20)).toBe(0);
    expect(pageOffset(2.5, 0)).toBe(0);
    expect(buildChargeItemPageQuery(' x ', 2, 500)).toEqual({
      offset: 100, limit: 100, queryParams: { keyword: 'x' },
    });
    expect(buildChargeItemPageQuery('  ', Number.POSITIVE_INFINITY, Number.NaN)).toEqual({
      offset: 0, limit: 20, queryParams: {},
    });
    expect(toCatalogPage([], 23949, 1, 20).totalPages).toBe(1198);
    expect(toCatalogPage([], Number.NaN, 0, -5)).toEqual({
      rows: [], total: 0, page: 1, pageSize: 20, totalPages: 1,
    });
    expect(toCatalogPage([], 41.9, 2, 20)).toMatchObject({ total: 41, totalPages: 3 });
  });

  it('needle: không chạm users sort/or-api/svcOrganizeId/languageType EN khóa cũ', () => {
    const lib = (f: string) => readFileSync(join(process.cwd(), 'src/lib', f), 'utf8');
    expect(lib('users.ts')).toContain('(Object.keys(USER_SORT_FIELDS) as UserSortKey[]).find');
    expect(lib('baseapi.ts')).toContain('svcOrganizeId');
    expect(lib('staff.ts')).toContain('foldText');
    expect(lib('drug-usage-dict.ts')).toContain('foldText');
    expect(lib('manage-api.ts')).toContain('safePageSize');
  });
});
