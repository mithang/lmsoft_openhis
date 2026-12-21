import { describe, expect, it } from 'vitest';
import { DepartmentSchema, type Department } from '@/lib/catalog';
import { filterByOrg, flagLabel, foldVi, resolveOrganizeId, searchDepartments, sortDepartments } from '@/lib/catalog';
import {
  buildChargeItemPageQuery,
  ChargeItemSchema,
  formatManageTimestamp,
  manageEnvelope,
  mzzybzLabel,
  pageOffset,
  parsePageParams,
  toCatalogPage,
} from '@/lib/manage-api';

/**
 * dot-118 #129 — danh mục khoa + phí MRMS. Fixture inline đúng shape
 * probe dot-118 (kế thừa research-14 14e/14f), không đọc file ngoài repo.
 */

const ORG_DEMO = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const ORG_OTHER = '77b15b1e-d867-4317-b65b-7c534920d4ff';
const TOP_ORG = 'd8ee85f8-d8d1-4b5c-bd9e-1761f44242d8';

// dot-2299: Department field NOT NULL bat buoc trong type.
const DEPT_FIXTURE: Department[] = [
  { id: 'dept-ks01', code: 'KS01', name: 'Khoa Noi', py: 'NK', organizeId: ORG_DEMO, topOrganizeId: TOP_ORG, ybksbm: 'A01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: false, zt: '1', creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', },
  { id: 'dept-ks04', code: 'KS04', name: 'Khoa Phu san', py: 'FK', organizeId: ORG_DEMO, topOrganizeId: TOP_ORG, ybksbm: 'A05.01', zxks: '1', zlks: '1', mzzybz: 0, yjbz: true, zt: '1', creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', },
  { id: 'dept-0001', code: '0001', name: 'Nha thuoc chi nhanh Minyang', py: 'MY', organizeId: ORG_OTHER, topOrganizeId: TOP_ORG, mzzybz: 0, yjbz: false, zt: '1', creatorCode: '000000', createTime: '2024-03-28T15:11:22.477', },
];

describe('catalog khoa — lọc org (dot-118 #129)', () => {
  it('lọc theo organizeId của user: loại khoa org khác dù chung topOrganizeId', () => {
    const rows = filterByOrg(DEPT_FIXTURE, ORG_DEMO);
    expect(rows.map((r) => r.code)).toEqual(['KS01', 'KS04']);
  });

  it('không phân biệt hoa/thường; org rỗng thì không lọc', () => {
    expect(filterByOrg(DEPT_FIXTURE, ORG_DEMO.toUpperCase())).toHaveLength(2);
    expect(filterByOrg(DEPT_FIXTURE, '')).toHaveLength(3);
  });

  it('dòng thiếu cả organizeId lẫn topOrganizeId thì giữ lại', () => {
    expect(filterByOrg([{ code: 'X' }], ORG_DEMO)).toHaveLength(1);
  });

  it('resolveOrganizeId ưu tiên organizeId trước topOrganizeId', () => {
    expect(resolveOrganizeId({ organizeId: ORG_DEMO, topOrganizeId: TOP_ORG } as never)).toBe(ORG_DEMO);
    expect(resolveOrganizeId({ topOrganizeId: TOP_ORG } as never)).toBe(TOP_ORG);
    expect(resolveOrganizeId({} as never)).toBe('');
  });
});

describe('catalog khoa — tìm kiếm + sắp xếp', () => {
  it('foldVi bỏ dấu', () => {
    expect(foldVi('Khoa Nội')).toBe('khoa noi');
    expect(foldVi('Điện tim')).toBe('dien tim');
  });

  it('tìm theo mã/tên/mã vần/mã BHYT, không cần dấu', () => {
    expect(searchDepartments(DEPT_FIXTURE, 'ks01').map((r) => r.code)).toEqual(['KS01']);
    expect(searchDepartments(DEPT_FIXTURE, 'phu san').map((r) => r.code)).toEqual(['KS04']);
    expect(searchDepartments(DEPT_FIXTURE, 'FK').map((r) => r.code)).toEqual(['KS04']);
    expect(searchDepartments(DEPT_FIXTURE, 'A05').map((r) => r.code)).toEqual(['KS04']);
    expect(searchDepartments(DEPT_FIXTURE, 'khong-co')).toEqual([]);
    expect(searchDepartments(DEPT_FIXTURE, '  ')).toHaveLength(3);
  });

  it('sortDepartments theo mã, không đổi mảng gốc', () => {
    const sorted = sortDepartments(DEPT_FIXTURE);
    expect(sorted.map((r) => r.code)).toEqual(['0001', 'KS01', 'KS04']);
    expect(DEPT_FIXTURE[0]?.code).toBe('KS01');
  });

  it('flagLabel: 1/0/true/false/mã lạ/rỗng', () => {
    expect(flagLabel('1')).toBe('Có');
    expect(flagLabel(true)).toBe('Có');
    expect(flagLabel('0')).toBe('Không');
    expect(flagLabel(false)).toBe('Không');
    expect(flagLabel('2')).toBe('Mã 2');
    expect(flagLabel(null)).toBe('—');
    expect(flagLabel(undefined)).toBe('—');
  });

  it('DepartmentSchema parse đúng shape probe 14e (kể cả field mới)', () => {
    const parsed = DepartmentSchema.parse({
      id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
      organizeId: ORG_DEMO,
      topOrganizeId: TOP_ORG,
      name: 'Khoa Phu san',
      code: 'KS04',
      py: 'FK',
      mzzybz: 0,
      yjbz: true,
      zt: '1',
      zxks: '1',
      ybksbm: 'A05.01',
      zlks: '1',
      // dot-2326: creatorCode/createTime NOT NULL theo spec entity.
      creatorCode: '000000', createTime: '2024-03-28T15:11:22.477',
    });
    expect(parsed.code).toBe('KS04');
    expect(parsed.ybksbm).toBe('A05.01');
    // dot-2299: code/name NOT NULL — null fail-closed (test dot2299).
    expect(DepartmentSchema.safeParse({ code: null, name: null }).success).toBe(false);
  });
});

describe('manage-api phí — hàm thuần (dot-118 #129)', () => {
  it('parsePageParams: mặc định + hợp lệ + lỗi', () => {
    expect(parsePageParams(new URLSearchParams(''))).toEqual({ page: 1, pageSize: 20 });
    expect(parsePageParams(new URLSearchParams('page=2&pageSize=50'))).toEqual({ page: 2, pageSize: 50 });
    expect(() => parsePageParams(new URLSearchParams('page=0'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('page=abc'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('pageSize=101'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('pageSize=0'))).toThrow();
  });

  it('pageOffset + toCatalogPage (total 23949, total 0)', () => {
    expect(pageOffset(1, 20)).toBe(0);
    expect(pageOffset(3, 20)).toBe(40);
    expect(toCatalogPage([1, 2], 23949, 1, 20).totalPages).toBe(1198);
    expect(toCatalogPage([], 0, 1, 20)).toEqual({ rows: [], total: 0, page: 1, pageSize: 20, totalPages: 1 });
  });

  it('buildChargeItemPageQuery: keyword trim, rỗng thì không gửi keyword', () => {
    expect(buildChargeItemPageQuery(' 20240613 ', 2, 20)).toEqual({
      offset: 20,
      limit: 20,
      queryParams: { keyword: '20240613' },
    });
    expect(buildChargeItemPageQuery('  ', 1, 20)).toEqual({ offset: 0, limit: 20, queryParams: {} });
  });

  it('manageEnvelope + formatManageTimestamp đúng format vendor', () => {
    const ts = formatManageTimestamp(new Date(Date.UTC(2026, 11, 14, -6, 2, 3)) /* dot-2050: instant UTC -> giờ ICT */);
    expect(ts).toBe('2026-12-14 01:02:03');
    const env = manageEnvelope({ offset: 0 }, ORG_DEMO);
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe(ORG_DEMO);
    expect(env.Data).toEqual({ offset: 0 });
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('mzzybzLabel: 0/1/2/mã lạ/rỗng', () => {
    expect(mzzybzLabel('0')).toContain('Chung');
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('2')).toBe('Nội trú');
    expect(mzzybzLabel('9')).toContain('Mã 9');
    expect(mzzybzLabel(null)).toBe('Chưa có dữ liệu');
  });

  it('ChargeItemSchema parse shape probe 14f, giữ trùng dllx nguyên văn', () => {
    const row = {
      OrganizeId: ORG_DEMO,
      sfxmId: 2305,
      sfxmCode: '20240613',
      sfxmmc: '门诊手册',
      sfdlCode: '04',
      py: 'MZSC',
      dw: '次',
      dj: 1.0,
      zfbl: 1.0,
      zfxz: '0',
      mzzybz: '0',
      sfbz: '1',
      ybdm: '001101000010000-AAAA000020',
      dllx: 'Xet nghiem',
    };
    const a = ChargeItemSchema.parse(row);
    const b = ChargeItemSchema.parse({ ...row, dllx: 'Kiem tra' });
    expect(a.sfxmCode).toBe(b.sfxmCode);
    expect(a.dllx).not.toBe(b.dllx);
    // dot-2297: field [Required] null/thieu fail-closed (truoc qua thanh null gia).
    expect(ChargeItemSchema.safeParse({ sfxmCode: null, dj: null }).success).toBe(false);
  });
});
