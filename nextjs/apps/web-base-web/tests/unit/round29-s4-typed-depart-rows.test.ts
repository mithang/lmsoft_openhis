import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { DepartRowsSchema, DepartSchema, catalogError } from '@/lib/catalog';

/**
 * Vòng 29 S4 — typed guards tầng mảng cho họ khoa (catalog.ts
 * DepartSchema, route GET /api/danh-muc/khoa), họ catalog còn
 * lỏng ở tầng mảng sau khi field-level đã siết dot-2315 và các
 * họ khác đã chốt tầng mảng vòng 26/27/28.
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs:74-83 GetsysDepartList chặn
 *   OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysDepartmentEntity>; SysDepartmentDmnService.GetList
 *   FindAllWithAttr toàn bộ bảng Sys_Department, không lọc
 *   zt/OrganizeId (route BFF tự lọc org sau).
 * - Entity SysDepartmentEntity (Center): Id
 *   [SugarColumn(IsPrimaryKey = true)] nên trùng id trong một
 *   payload là lệch spec, không thể là dữ liệu thật; so trùng
 *   không phân biệt hoa/thường + bỏ khoảng trắng cuối theo so
 *   sánh SQL Server (tiền lệ FailedCodeMessage vòng 28 S5).
 * - Code KHÔNG chứng minh duy nhất (không unique constraint
 *   trong entity; cùng mã khoa ở hai cơ sở khác nhau là thật vì
 *   service trả mọi org) nên trùng code khác id không chặn.
 * - Mảng thưa có lỗ là payload lệch spec (mẫu vòng 26/27/28):
 *   từng bị bỏ lặng thành danh sách khoa thiếu/rỗng giả.
 *
 * Trước sửa route khoa chỉ truyền DepartSchema cho
 * fetchCatalog (baseApiTypedRows = z.array trần): trùng id qua
 * thành tổng khoa giả 200, mảng thưa qua thành thiếu dòng lặng.
 * Nay DepartRowsSchema fail-closed: ApiClient ném BAD_SCHEMA
 * -> route catalogError 502 tiếng Việt có dấu; [] rỗng thật,
 * zt='0', null cột nullable, passthrough field lạ giữ nguyên.
 */

const departReal = {
  id: 'd1',
  organizeId: 'org-a',
  topOrganizeId: 'org-top',
  parentId: null,
  name: 'Khoa Phụ sản',
  code: 'KS04',
  py: 'FK',
  mzzybz: 0,
  yjbz: true,
  creatorCode: '000000',
  createTime: '2024-03-28T15:11:22.477',
  lastModifyTime: null,
  lastModifierCode: null,
  px: null,
  zt: '1',
  zxks: '1',
  ybksbm: null,
  iscz: null,
  ybksbm2: null,
  zlks: '1',
};

describe('vòng 29 S4 — DepartRowsSchema giữ dữ liệu thật', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua; zt=0 hợp lệ (service không lọc zt)', () => {
    expect(DepartRowsSchema.parse([departReal])).toEqual([departReal]);
    expect(DepartRowsSchema.parse([])).toEqual([]);
    expect(DepartRowsSchema.parse([{ ...departReal, zt: '0' }])[0]?.zt).toBe('0');
  });

  it('trùng code khác id / khác cơ sở không chặn (Code không chứng minh duy nhất)', () => {
    const rows = DepartRowsSchema.parse([
      departReal,
      { ...departReal, id: 'd2', organizeId: 'org-b' },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.code).toBe(rows[1]?.code);
  });

  it('null cột nullable + field lạ vendor thêm passthrough giữ nguyên', () => {
    const parsed = DepartRowsSchema.parse([{ ...departReal, cotLa: 'x' }]);
    expect(parsed[0]?.parentId).toBeNull();
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
  });
});

describe('vòng 29 S4 — DepartRowsSchema payload lệch spec fail-closed', () => {
  it('trùng id (PK) bị chặn, kể cả khác hoa/thường + khoảng trắng cuối SQL', () => {
    expect(DepartRowsSchema.safeParse([departReal, departReal]).success).toBe(false);
    expect(
      DepartRowsSchema.safeParse([departReal, { ...departReal, id: 'D1 ', code: 'KS99' }])
        .success,
    ).toBe(false);
    expect(
      DepartRowsSchema.safeParse([
        departReal,
        { ...departReal, id: 'd2' },
        { ...departReal, id: 'd2', code: 'KS98' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu khoa', () => {
    const sparse: unknown[] = [departReal];
    sparse.length = 2;
    expect(DepartRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = departReal;
    expect(DepartRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / payload không phải mảng vẫn bị chặn như field-level cũ', () => {
    expect(DepartRowsSchema.safeParse([departReal, null]).success).toBe(false);
    expect(DepartRowsSchema.safeParse([{}]).success).toBe(false);
    expect(DepartRowsSchema.safeParse(null).success).toBe(false);
    expect(DepartRowsSchema.safeParse({}).success).toBe(false);
    expect(DepartSchema.safeParse(departReal).success).toBe(true);
  });
});

describe('vòng 29 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route khoa nối DepartRowsSchema (chốt trùng/thưa ở đường thật)', () => {
    const khoa = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/khoa/route.ts'),
      'utf8',
    );
    expect(khoa).toContain('DepartRowsSchema');
    expect(khoa).toContain('GetsysDepartList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không tổng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách khoa',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách khoa');
    expect(body.kind).toBe('UPSTREAM');
  });
});
