import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  PatiAreaRowsSchema,
  PatiAreaSchema,
  WardDeptRelationRowsSchema,
  WardDeptRelationSchema,
  catalogError,
} from '@/lib/catalog';

/**
 * Vòng 31 S4 — typed guards tầng mảng cho họ khu bệnh / quan hệ
 * khoa–khu (catalog.ts PatiAreaSchema/WardDeptRelationSchema,
 * route GET /api/danh-muc/khu-benh và /api/danh-muc/khu-theo-khoa),
 * họ catalog còn lỏng ở tầng mảng sau khi field-level đã siết
 * vòng 23 S4 và các họ khác đã chốt tầng mảng vòng 26–30
 * (residual vòng 30 S4 nêu tên).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs:90-99 GetsysPatiAreaList chặn
 *   OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysWardVEntity> (view V_S_xt_bq);
 *   SysWardDmnService.GetbqList lọc zt == "1" &&
 *   OrganizeId == orgId.
 * - Bảng gốc xt_bq: SysWardEntity.bqId
 *   [SugarColumn(IsPrimaryKey = true)] nên trùng bqId trong một
 *   payload là lệch spec, không thể là dữ liệu thật. bqCode
 *   KHÔNG chứng minh duy nhất (không unique constraint trong
 *   entity; JOIN gốc luôn kèm OrganizeId) nên trùng bqCode khác
 *   bqId không chặn.
 * - OrgServiceController.cs:154-163 GetsysWardDeptRelation
 *   SUCCESS vô điều kiện List<SysDepartmentWardRelationVO>;
 *   SysWardDmnService.GetWardbyDept SQL LEFT JOIN xt_bq →
 *   Sys_DepartmentWardRelation → Sys_Department, KHÔNG DISTINCT,
 *   nên trùng cặp (ks, bq) vẫn có thể là dữ liệu thật khi bảng
 *   quan hệ có dòng trùng — không chặn trùng ở họ này, chỉ chốt
 *   mảng thưa.
 * - Mảng thưa có lỗ là payload lệch spec (mẫu vòng 26–30): từng
 *   bị bỏ lặng thành danh sách thiếu dòng.
 *
 * Trước sửa hai route chỉ truyền schema dòng cho fetchCatalog
 * (baseApiTypedRows = z.array trần): trùng bqId qua thành tổng
 * khu bệnh giả 200, mảng thưa qua thành thiếu dòng lặng. Nay
 * PatiAreaRowsSchema/WardDeptRelationRowsSchema fail-closed:
 * ApiClient ném BAD_SCHEMA -> route catalogError 502 tiếng Việt
 * có dấu; [] rỗng thật, bqId 0/biên int32, null cột nullable,
 * ks/ksmc null (LEFT JOIN), trùng cặp quan hệ và passthrough
 * field lạ giữ nguyên.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const wardReal = {
  bqId: 1,
  bqCode: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  organizeId: DEMO_ORG,
  py: 'NKyiBQ',
  zt: '1',
};
const relationReal = {
  ks: 'KS09',
  ksmc: 'Khoa Noi tru tong hop',
  kspy: null,
  bq: '00000012',
  bqmc: 'Khu 1 Khoa Noi',
  bqpy: null,
};

describe('vòng 31 S4 — PatiAreaRowsSchema giữ dữ liệu thật', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(PatiAreaRowsSchema.parse([wardReal])).toEqual([wardReal]);
    expect(PatiAreaRowsSchema.parse([])).toEqual([]);
  });

  it('trùng bqCode khác bqId không chặn (bqCode không chứng minh duy nhất)', () => {
    const rows = PatiAreaRowsSchema.parse([wardReal, { ...wardReal, bqId: 2 }]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.bqCode).toBe(rows[1]?.bqCode);
  });

  it('bqId 0 / biên int32 / null cột nullable / field lạ passthrough giữ nguyên', () => {
    const parsed = PatiAreaRowsSchema.parse([
      { ...wardReal, bqId: 0, bqCode: null, bqmc: null, py: null, cotLa: 'x' },
      { ...wardReal, bqId: 2147483647 },
      { ...wardReal, bqId: -2147483648 },
    ]);
    expect(parsed[0]?.bqId).toBe(0);
    expect(parsed[0]?.bqCode).toBeNull();
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.bqId).toBe(2147483647);
    expect(parsed[2]?.bqId).toBe(-2147483648);
  });
});

describe('vòng 31 S4 — PatiAreaRowsSchema payload lệch spec fail-closed', () => {
  it('trùng bqId (PK xt_bq) bị chặn, kể cả trùng 0 và trùng ở dòng thứ ba', () => {
    expect(PatiAreaRowsSchema.safeParse([wardReal, wardReal]).success).toBe(false);
    expect(
      PatiAreaRowsSchema.safeParse([
        { ...wardReal, bqId: 0 },
        { ...wardReal, bqId: 0, bqCode: '99999999' },
      ]).success,
    ).toBe(false);
    expect(
      PatiAreaRowsSchema.safeParse([
        wardReal,
        { ...wardReal, bqId: 2 },
        { ...wardReal, bqId: 2, bqCode: '99999998' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu khu bệnh', () => {
    const sparse: unknown[] = [wardReal];
    sparse.length = 2;
    expect(PatiAreaRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = wardReal;
    expect(PatiAreaRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / bqId NaN-Infinity-ngoài int32 / payload không phải mảng vẫn bị chặn', () => {
    expect(PatiAreaRowsSchema.safeParse([wardReal, null]).success).toBe(false);
    expect(PatiAreaRowsSchema.safeParse([{}]).success).toBe(false);
    expect(PatiAreaRowsSchema.safeParse([{ ...wardReal, bqId: Number.NaN }]).success).toBe(false);
    expect(
      PatiAreaRowsSchema.safeParse([{ ...wardReal, bqId: Number.POSITIVE_INFINITY }]).success,
    ).toBe(false);
    expect(PatiAreaRowsSchema.safeParse([{ ...wardReal, bqId: 2147483648 }]).success).toBe(false);
    expect(PatiAreaRowsSchema.safeParse(null).success).toBe(false);
    expect(PatiAreaRowsSchema.safeParse({}).success).toBe(false);
    expect(PatiAreaSchema.safeParse(wardReal).success).toBe(true);
  });
});

describe('vòng 31 S4 — WardDeptRelationRowsSchema giữ dữ liệu thật, chốt mảng thưa', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua; ks/ksmc null (LEFT JOIN) giữ nguyên', () => {
    expect(WardDeptRelationRowsSchema.parse([relationReal])).toEqual([relationReal]);
    expect(WardDeptRelationRowsSchema.parse([])).toEqual([]);
    const unlinked = { ...relationReal, ks: null, ksmc: null };
    expect(WardDeptRelationRowsSchema.parse([unlinked])).toEqual([unlinked]);
  });

  it('trùng cặp (ks, bq) không chặn (SQL gốc không DISTINCT, có thể là dữ liệu thật)', () => {
    const rows = WardDeptRelationRowsSchema.parse([relationReal, relationReal]);
    expect(rows).toHaveLength(2);
    const unlinked = { ...relationReal, ks: null, ksmc: null };
    expect(WardDeptRelationRowsSchema.parse([unlinked, unlinked])).toHaveLength(2);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu quan hệ khoa–khu', () => {
    const sparse: unknown[] = [relationReal];
    sparse.length = 2;
    expect(WardDeptRelationRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = relationReal;
    expect(WardDeptRelationRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / kspy-bqpy khác null / payload không phải mảng vẫn bị chặn', () => {
    expect(WardDeptRelationRowsSchema.safeParse([relationReal, null]).success).toBe(false);
    expect(WardDeptRelationRowsSchema.safeParse([{}]).success).toBe(false);
    expect(
      WardDeptRelationRowsSchema.safeParse([{ ...relationReal, kspy: 'NK' }]).success,
    ).toBe(false);
    expect(WardDeptRelationRowsSchema.safeParse(null).success).toBe(false);
    expect(WardDeptRelationRowsSchema.safeParse({}).success).toBe(false);
    expect(WardDeptRelationSchema.safeParse(relationReal).success).toBe(true);
  });
});

describe('vòng 31 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route khu-benh nối PatiAreaRowsSchema (chốt trùng/thưa ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/khu-benh/route.ts'),
      'utf8',
    );
    expect(route).toContain('PatiAreaRowsSchema');
    expect(route).toContain('GetsysPatiAreaList');
  });

  it('route khu-theo-khoa nối WardDeptRelationRowsSchema (chốt thưa ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/khu-theo-khoa/route.ts'),
      'utf8',
    );
    expect(route).toContain('WardDeptRelationRowsSchema');
    expect(route).toContain('GetsysWardDeptRelation');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không tổng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách khu bệnh',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách khu bệnh');
    expect(body.kind).toBe('UPSTREAM');
  });
});
