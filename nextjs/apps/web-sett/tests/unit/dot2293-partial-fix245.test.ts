import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema, requireAdminOpsRows,
} from '@/lib/admin-ops';
import { baseApiTypedRows } from '@/lib/baseapi';
import { ChargeItemSchema, PageDataSchema } from '@/lib/manage-api';

// dot-2293 (partial-fix245, residual verify283/284): spec .NET
// truc tiep tung endpoint, khong nhanh SUCCESS+Data/rows null:
// - OrgServiceController.cs:74-83 GetsysDepartList, cs:90-98
//   GetsysPatiAreaList, cs:154-162 GetsysWardDeptRelation:
//   OrganizeId trang -> FAIL, con lai SUCCESS Data=List service
//   (SysDepartmentDmnService.cs:22-25 FindAllWithAttr /
//   SysWardDmnService.cs:17-21 GetByWhereWithAttr / cs:29,44-48
//   GetListBySqlQuery; SugarRepository.cs:466-469/497-500
//   ToListAsync, cs:571-579 SqlQueryAsync) — 0 dong la [].
// - BaseDataController.cs:116-128 GetChargeItemPageAsync service
//   null -> FAIL, chi SUCCESS Data=itemData;
//   ChargeItemService.cs:74,98,149 -> BaseDmnService.cs:256-264
//   GetJoinPageList rows=ToPageListAsync(PageIndexOffset(offset,
//   limit),limit,totalNumber), total=totalNumber int
//   (PageResponse.cs:6), Adapt cung kieu — rows luon List khi
//   SUCCESS, PageResponse.cs:15 rows T? chi la khai bao generic.
//   BFF offset=(page-1)*pageSize, limit=pageSize ->
//   PageIndexOffset (BaseDmnService.cs:367-374) = page,
//   rows.length xac dinh duy nhat theo (total,page,pageSize).
// Field-level ChargeItem da siet dot-2298; admin-ops da siet dot-2301.
const good = {
  sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
  py: 'P', dw: 'lan', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0',
  sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
};
const rowsOf = (n: number) => Array.from({ length: n }, (_, i) => ({ ...good, sfxmId: i + 1 }));
const schema = (page: number, pageSize: number) => PageDataSchema(ChargeItemSchema, page, pageSize);

describe('dot-2293 web-sett admin-ops nullable + PageDataSchema invariant (partial-fix245)', () => {
  it('admin-ops: [] rong that giu, null/thieu fail-closed o guard', () => {
    expect(requireAdminOpsRows([], 'khoa/phòng')).toEqual([]);
    expect(requireAdminOpsRows([{ id: 'd1' }], 'khoa/phòng')).toHaveLength(1);
    expect(() => requireAdminOpsRows(null, 'khoa/phòng')).toThrow(/rỗng thật là \[\]/);
    expect(() => requireAdminOpsRows(undefined, 'khu bệnh')).toThrow(/SUCCESS phải trả danh sách/);
    for (const rowSchema of [DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema]) {
      const rows = baseApiTypedRows(rowSchema as Parameters<typeof baseApiTypedRows>[0]);
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.safeParse([null]).success).toBe(false);
      // dot-2301: field-level strict — dong {} fail-closed.
      expect(rows.safeParse([{}]).success).toBe(false);
    }
  });

  it('PageData: rong that, trang vuot cuoi, full/partial page giu nguyen', () => {
    expect(schema(1, 20).parse({ rows: [], total: 0 })).toMatchObject({ rows: [], total: 0 });
    expect(schema(9999, 20).parse({ rows: [], total: 23949 }).total).toBe(23949);
    expect(schema(1, 20).parse({ rows: rowsOf(20), total: 23949 }).rows).toHaveLength(20);
    expect(schema(2, 20).parse({ rows: rowsOf(5), total: 25 }).rows).toHaveLength(5);
    expect(schema(1, 20).parse({ rows: rowsOf(3), total: 3 }).rows).toHaveLength(3);
    // dot-2298: dong {} fail-closed (field-level da siet).
    expect(schema(1, 20).safeParse({ rows: [{}], total: 1 }).success).toBe(false);
  });

  it('PageData: rows null/thieu/sai kieu fail-closed', () => {
    expect(schema(1, 20).safeParse({ rows: null, total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: 'x', total: 0 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: [null], total: 1 }).success).toBe(false);
  });

  it('PageData: total rac fail-closed', () => {
    for (const total of [-1, 1.5, NaN, Infinity, '25', null, undefined, Number.MAX_SAFE_INTEGER + 1]) {
      expect(schema(1, 20).safeParse({ rows: [], total }).success, String(total)).toBe(false);
    }
    expect(schema(1, 20).safeParse({ rows: [] }).success).toBe(false);
  });

  it('PageData: slice lech invariant + tham so trang rac fail-closed', () => {
    expect(schema(1, 20).safeParse({ rows: rowsOf(19), total: 23949 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: rowsOf(21), total: 23949 }).success).toBe(false);
    expect(schema(2, 20).safeParse({ rows: rowsOf(20), total: 25 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: rowsOf(1), total: 0 }).success).toBe(false);
    expect(schema(9999, 20).safeParse({ rows: rowsOf(1), total: 23949 }).success).toBe(false);
    expect(schema(1, 20).safeParse({ rows: [], total: 5 }).success).toBe(false);
    expect(schema(0, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(1.5, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(1, 0).safeParse({ rows: [], total: 0 }).success).toBe(false);
    expect(schema(NaN, 20).safeParse({ rows: [], total: 0 }).success).toBe(false);
  });

  it('source-lock: khong con nullable caller/rows ?? [], guard + invariant co mat', () => {
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    expect(admin).not.toContain('baseApiTypedRows(DepartmentSchema).nullable()');
    expect(admin).not.toContain('baseApiTypedRows(PatiAreaSchema).nullable()');
    expect(admin).not.toContain('baseApiTypedRows(WardDeptRelationSchema).nullable()');
    expect(admin).not.toContain('return rows ?? []');
    expect(admin).toContain('requireAdminOpsRows(rows,');
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('rows: typedRows<z.output<T>>(rowSchema),');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()');
    expect(manage).not.toContain('data.rows ?? []');
    expect(manage).toContain('PageDataSchema(ChargeItemSchema, page, pageSize)');
  });
});
