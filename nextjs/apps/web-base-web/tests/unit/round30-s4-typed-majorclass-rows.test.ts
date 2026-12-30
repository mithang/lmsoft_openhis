import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { MajorClassRowsSchema, MajorClassSchema, catalogError } from '@/lib/catalog';

/**
 * Vòng 30 S4 — typed guards tầng mảng cho họ nhóm thu phí
 * (catalog.ts MajorClassSchema, route GET
 * /api/danh-muc/nhom-thu-phi), họ catalog còn lỏng ở tầng mảng
 * sau khi field-level đã siết vòng 24 S4 và các họ khác đã chốt
 * tầng mảng vòng 26/27/28/29 (residual vòng 29 S4 nêu tên).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - OrgServiceController.cs:106-115 GetsysMajorClassList chặn
 *   OrganizeId trắng (FAIL), còn lại SUCCESS vô điều kiện
 *   List<SysChargeCategoryVEntity> (view V_S_xt_sfdl);
 *   SysChargeCategoryDmnService.GetList lọc zt == "1" &&
 *   OrganizeId == orgId.
 * - Bảng gốc xt_sfdl: SysChargeCategoryEntity.dlId
 *   [SugarColumn(IsPrimaryKey = true, IsIdentity = true)] nên
 *   trùng dlId trong một payload là lệch spec, không thể là dữ
 *   liệu thật (view chiếu 1-1 cột dlId, không JOIN nhân dòng
 *   trong entity đích).
 * - dlCode KHÔNG chứng minh duy nhất (không unique constraint
 *   trong entity; các JOIN gốc luôn kèm OrganizeId) nên trùng
 *   dlCode khác dlId không chặn.
 * - Mảng thưa có lỗ là payload lệch spec (mẫu vòng
 *   26/27/28/29): từng bị bỏ lặng thành danh sách thiếu dòng.
 *
 * Trước sửa route nhom-thu-phi chỉ truyền MajorClassSchema cho
 * fetchCatalog (baseApiTypedRows = z.array trần): trùng dlId qua
 * thành tổng nhóm thu phí giả 200, mảng thưa qua thành thiếu
 * dòng lặng. Nay MajorClassRowsSchema fail-closed: ApiClient ném
 * BAD_SCHEMA -> route catalogError 502 tiếng Việt có dấu; []
 * rỗng thật, dlId 0/biên int32, null cột nullable, passthrough
 * field lạ giữ nguyên.
 */

const DEMO_ORG = '6d5752a7-234a-403e-aa1c-df8b45d3469f';
const majorReal = {
  dlId: 2700,
  dlCode: '104',
  dlmc: 'Phi xet nghiem',
  organizeId: DEMO_ORG,
  py: 'JYF',
  mzprintreportcode: '104',
  mzprintbillcode: '104',
  parentId: null,
  reportdlcode: null,
  dllb: 2,
  zt: '1',
};

describe('vòng 30 S4 — MajorClassRowsSchema giữ dữ liệu thật', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(MajorClassRowsSchema.parse([majorReal])).toEqual([majorReal]);
    expect(MajorClassRowsSchema.parse([])).toEqual([]);
  });

  it('trùng dlCode khác dlId không chặn (dlCode không chứng minh duy nhất)', () => {
    const rows = MajorClassRowsSchema.parse([majorReal, { ...majorReal, dlId: 2701 }]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.dlCode).toBe(rows[1]?.dlCode);
  });

  it('dlId 0 / biên int32 / null cột nullable / field lạ passthrough giữ nguyên', () => {
    const parsed = MajorClassRowsSchema.parse([
      { ...majorReal, dlId: 0, dlCode: null, dlmc: null, py: null, dllb: null, cotLa: 'x' },
      { ...majorReal, dlId: 2147483647, parentId: -2147483648 },
    ]);
    expect(parsed[0]?.dlId).toBe(0);
    expect(parsed[0]?.dlCode).toBeNull();
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.dlId).toBe(2147483647);
  });
});

describe('vòng 30 S4 — MajorClassRowsSchema payload lệch spec fail-closed', () => {
  it('trùng dlId (PK identity xt_sfdl) bị chặn, kể cả trùng 0 và trùng ở dòng thứ ba', () => {
    expect(MajorClassRowsSchema.safeParse([majorReal, majorReal]).success).toBe(false);
    expect(
      MajorClassRowsSchema.safeParse([
        { ...majorReal, dlId: 0 },
        { ...majorReal, dlId: 0, dlCode: '999' },
      ]).success,
    ).toBe(false);
    expect(
      MajorClassRowsSchema.safeParse([
        majorReal,
        { ...majorReal, dlId: 2701 },
        { ...majorReal, dlId: 2701, dlCode: '998' },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu nhóm thu phí', () => {
    const sparse: unknown[] = [majorReal];
    sparse.length = 2;
    expect(MajorClassRowsSchema.safeParse(sparse).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = majorReal;
    expect(MajorClassRowsSchema.safeParse(sparseMid).success).toBe(false);
  });

  it('dòng rác / dlId NaN-Infinity-ngoài int32 / payload không phải mảng vẫn bị chặn', () => {
    expect(MajorClassRowsSchema.safeParse([majorReal, null]).success).toBe(false);
    expect(MajorClassRowsSchema.safeParse([{}]).success).toBe(false);
    expect(MajorClassRowsSchema.safeParse([{ ...majorReal, dlId: Number.NaN }]).success).toBe(false);
    expect(
      MajorClassRowsSchema.safeParse([{ ...majorReal, dlId: Number.POSITIVE_INFINITY }]).success,
    ).toBe(false);
    expect(MajorClassRowsSchema.safeParse([{ ...majorReal, dlId: 2147483648 }]).success).toBe(false);
    expect(MajorClassRowsSchema.safeParse(null).success).toBe(false);
    expect(MajorClassRowsSchema.safeParse({}).success).toBe(false);
    expect(MajorClassSchema.safeParse(majorReal).success).toBe(true);
  });
});

describe('vòng 30 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route nhom-thu-phi nối MajorClassRowsSchema (chốt trùng/thưa ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/danh-muc/nhom-thu-phi/route.ts'),
      'utf8',
    );
    expect(route).toContain('MajorClassRowsSchema');
    expect(route).toContain('GetsysMajorClassList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không tổng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', { code: 'BAD_SCHEMA', status: 502 }),
      'danh sách nhóm thu phí',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách nhóm thu phí');
    expect(body.kind).toBe('UPSTREAM');
  });
});
