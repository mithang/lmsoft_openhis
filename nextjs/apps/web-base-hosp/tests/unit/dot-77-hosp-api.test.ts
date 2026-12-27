import { describe, expect, it } from 'vitest';
import {
  HOSP_TOKEN_TYPE,
  SupplierSchema,
  formatHospTimestamp,
  hospEnvelope,
  paginateSuppliers,
} from '@/lib/hosp-api';
import { SUPPLIER_ROWS_RAW } from '../fixtures/dot-77/supplier-fixtures';

describe('hosp-api.ts — dot-77 #70 nhà cung cấp thuốc', () => {
  it('TokenType nhất quán "base.api" (AppId HOSP.API)', () => {
    expect(HOSP_TOKEN_TYPE).toBe('base.api');
  });

  it('SupplierSchema parse đúng 3 dòng thật từ probe (gysId int → string)', () => {
    const rows = SUPPLIER_ROWS_RAW.map((r) => SupplierSchema.parse(r));
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ gysId: '3526', gysCode: '00000030', py: 'XX' });
    expect(rows[1]).toMatchObject({ gysId: '3527', gysCode: '00000032', py: 'skyy' });
    expect(rows[2]).toMatchObject({ gysId: '3528', gysCode: '00000033', py: 'txyy' });
    // Tên NCC giữ nguyên giá trị gốc (chưa dịch), không tự dịch.
    expect(rows[1].gysmc).toBe('新致开源医药有限责任公司');
  });

  it('SupplierSchema chỉ giữ đúng 4 field API trả (không bịa liên hệ/địa chỉ)', () => {
    const row = SupplierSchema.parse(SUPPLIER_ROWS_RAW[0]);
    expect(Object.keys(row).sort()).toEqual(['gysCode', 'gysId', 'gysmc', 'py']);
  });

  it('formatHospTimestamp đúng dạng ISO local yyyy-MM-ddTHH:mm:ss', () => {
    expect(formatHospTimestamp(new Date(Date.UTC(2026, 11, 13, 0, 7, 7)) /* dot-2050: instant UTC -> giờ ICT */)).toBe('2026-12-13T07:07:07');
  });

  it('hospEnvelope bọc đủ Token + TokenType + Timestamp + identity (dot-2875 ký v2)', () => {
    const env = hospEnvelope(
      { keyword: 'skyy' },
      'guid-token',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      'MedicineSupplier.Query',
    );
    expect(env.Token).toBe('guid-token');
    expect(env.TokenType).toBe('base.api');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(env.keyword).toBe('skyy');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');
  });

  it('paginateSuppliers: 3 dòng, pageSize 10 → 1 trang, đủ 3 dòng', () => {
    const rows = SUPPLIER_ROWS_RAW.map((r) => SupplierSchema.parse(r));
    const p = paginateSuppliers(rows, 1, 10);
    expect(p).toMatchObject({ total: 3, page: 1, pageSize: 10, totalPages: 1 });
    expect(p.rows).toHaveLength(3);
  });

  it('paginateSuppliers: pageSize 2 → 2 trang (2 + 1 dòng)', () => {
    const rows = SUPPLIER_ROWS_RAW.map((r) => SupplierSchema.parse(r));
    const p1 = paginateSuppliers(rows, 1, 2);
    expect(p1).toMatchObject({ total: 3, page: 1, totalPages: 2 });
    expect(p1.rows.map((r) => r.gysCode)).toEqual(['00000030', '00000032']);
    const p2 = paginateSuppliers(rows, 2, 2);
    expect(p2.rows.map((r) => r.gysCode)).toEqual(['00000033']);
  });

  it('paginateSuppliers: page vượt tổng → kẹp về trang cuối; rỗng → 1 trang rỗng', () => {
    const rows = SUPPLIER_ROWS_RAW.map((r) => SupplierSchema.parse(r));
    expect(paginateSuppliers(rows, 99, 2).page).toBe(2);
    const empty = paginateSuppliers([], 1, 10);
    expect(empty).toMatchObject({ total: 0, page: 1, totalPages: 1 });
    expect(empty.rows).toHaveLength(0);
  });

  it('paginateSuppliers: pageSize vượt 100 → kẹp 100; pageSize 0 → mặc định 10', () => {
    const rows = SUPPLIER_ROWS_RAW.map((r) => SupplierSchema.parse(r));
    expect(paginateSuppliers(rows, 1, 500).pageSize).toBe(100);
    expect(paginateSuppliers(rows, 1, 0).pageSize).toBe(10);
  });
});
