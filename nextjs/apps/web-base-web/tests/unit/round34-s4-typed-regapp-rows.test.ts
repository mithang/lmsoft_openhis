import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import { AuthAppRowSchema, BaseApiRegAppRowsSchema } from '@/lib/baseapi';
import { catalogError } from '@/lib/catalog';

/**
 * Vòng 34 S4 — typed guards tầng mảng họ ứng dụng hệ thống
 * (GetRegAppList, route GET /api/applications), họ catalog qua
 * fetchCatalog còn lỏng duy nhất sau vòng 32 S4 (residual vòng
 * 32/33 nêu tên): route chỉ truyền AuthAppRowSchema nên trùng
 * khóa chính/mảng thưa qua thành tổng ứng dụng giả 200, trong
 * khi đường svc (BaseApiRegAppRowsSchema) và phía client
 * (regAppRowsState vòng 18/19 S1) đã chốt trùng nhưng mảng
 * thưa vẫn lọt qua z.array trần ở đường svc.
 *
 * Spec gốc đối chiếu trực tiếp:
 * - SystemController.cs GetRegAppListAsync SUCCESS vô điều kiện
 *   BusResult<List<AuthAppVO>>; AppManageDmnService.GetRegAppList
 *   GetByWhere(zt == "1").Adapt<List<AuthAppVO>>() nên [] là rỗng
 *   thật, Data=null không phải rỗng thật.
 * - SysAuthAppEntity (bảng Sys_Auth_App): AuthId
 *   [SugarColumn(IsPrimaryKey = true)] nên trùng authId trong một
 *   payload là lệch spec; AppId [Required] StringLength(50),
 *   GetAppInfo/GetAppFriend tra cứu GetFirstOrDefault theo AppId
 *   nên trùng appId làm danh tính ứng dụng mơ hồ (đường svc/client
 *   đã chốt trùng appId vòng 18/19 S1 — vòng này đồng bộ đường
 *   catalog, không nới). So trùng bỏ khoảng trắng bao và không
 *   phân biệt hoa/thường theo so sánh SQL Server (tiền lệ khóa
 *   chuỗi catalog vòng 28/29 S4).
 * - Mảng thưa có lỗ là payload lệch spec (mẫu vòng 26–32): từng
 *   bị bỏ lặng thành danh sách thiếu ứng dụng.
 * - Field-level giữ nguyên dot-2352/vòng 18 S1: authId/appId/
 *   appName chuỗi không trắng, mã Infinity/NaN dạng chữ chặn,
 *   domain chuỗi bắt buộc có mặt nhưng trắng là thật, host
 *   nullable/thiếu, authType int32 nullable (0/null/biên giữ,
 *   không siết enum 1/2), passthrough field lạ vendor thêm.
 *
 * Lệch spec → ApiClient ném BAD_SCHEMA → route catalogError 502
 * tiếng Việt có dấu, không tổng giả.
 */

const appReal = {
  authId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  appId: 'BASE.BASE',
  appName: 'Quản trị dữ liệu cơ sở',
  domain: '',
  host: ' ',
  authType: 1,
};
const appSecond = {
  authId: 'a1b2c3d4-0000-4000-8000-000000000002',
  appId: 'CIS',
  appName: 'Khám chữa bệnh',
  domain: 'cis.local',
  host: null,
  authType: 2,
};

describe('vòng 34 S4 — BaseApiRegAppRowsSchema giữ dữ liệu thật', () => {
  it('dòng thật qua nguyên vẹn; [] rỗng thật qua', () => {
    expect(BaseApiRegAppRowsSchema.parse([appReal, appSecond])).toEqual([
      appReal,
      appSecond,
    ]);
    expect(BaseApiRegAppRowsSchema.parse([])).toEqual([]);
  });

  it('authType 0/null/biên int32, host thiếu, field lạ passthrough giữ nguyên', () => {
    const { host: _host, ...noHost } = appReal;
    const parsed = BaseApiRegAppRowsSchema.parse([
      { ...noHost, authType: 0, cotLa: 'x' },
      { ...appSecond, authType: null },
      {
        ...appSecond,
        authId: 'a1b2c3d4-0000-4000-8000-000000000003',
        appId: 'MRQC',
        authType: 2147483647,
      },
      {
        ...appSecond,
        authId: 'a1b2c3d4-0000-4000-8000-000000000004',
        appId: 'OR',
        authType: -2147483648,
      },
    ]);
    expect(parsed[0]?.authType).toBe(0);
    expect((parsed[0] as Record<string, unknown>)['cotLa']).toBe('x');
    expect(parsed[1]?.authType).toBeNull();
    expect(parsed[2]?.authType).toBe(2147483647);
    expect(parsed[3]?.authType).toBe(-2147483648);
  });

  it('trùng appName/domain/host/authType khác authId+appId không chặn', () => {
    const rows = BaseApiRegAppRowsSchema.parse([
      appReal,
      { ...appSecond, appName: appReal.appName, domain: appReal.domain, authType: 1 },
    ]);
    expect(rows).toHaveLength(2);
  });
});

describe('vòng 34 S4 — chốt trùng khóa chính/danh tính + mảng thưa', () => {
  it('trùng authId (khóa chính Sys_Auth_App) bị chặn, kể cả dòng thứ ba', () => {
    expect(BaseApiRegAppRowsSchema.safeParse([appReal, appReal]).success).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([
        appReal,
        appSecond,
        { ...appSecond, appId: 'MRQC' },
      ]).success,
    ).toBe(false);
  });

  it('trùng authId khác khoảng trắng bao/hoa-thường vẫn bị chặn (so sánh SQL Server)', () => {
    expect(
      BaseApiRegAppRowsSchema.safeParse([
        appReal,
        { ...appSecond, authId: ` ${appReal.authId.toUpperCase()} ` },
      ]).success,
    ).toBe(false);
  });

  it('trùng appId bị chặn, kể cả khác khoảng trắng bao/hoa-thường', () => {
    expect(
      BaseApiRegAppRowsSchema.safeParse([appReal, { ...appSecond, appId: appReal.appId }])
        .success,
    ).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([
        appReal,
        { ...appSecond, appId: ` ${appReal.appId.toLowerCase()} ` },
      ]).success,
    ).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu ứng dụng', () => {
    const sparseTail: unknown[] = [appReal];
    sparseTail.length = 2;
    expect(BaseApiRegAppRowsSchema.safeParse(sparseTail).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = appReal;
    expect(BaseApiRegAppRowsSchema.safeParse(sparseMid).success).toBe(false);
    const sparseOnly: unknown[] = [];
    sparseOnly.length = 3;
    expect(BaseApiRegAppRowsSchema.safeParse(sparseOnly).success).toBe(false);
  });

  it('dòng rác / mã Infinity-NaN / authType lẻ-ngoài int32 / không phải mảng vẫn bị chặn', () => {
    expect(BaseApiRegAppRowsSchema.safeParse([appReal, null]).success).toBe(false);
    expect(BaseApiRegAppRowsSchema.safeParse([{}]).success).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([{ ...appReal, authId: 'Infinity' }]).success,
    ).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([{ ...appReal, appId: 'NaN' }]).success,
    ).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([{ ...appReal, authType: 1.5 }]).success,
    ).toBe(false);
    expect(
      BaseApiRegAppRowsSchema.safeParse([{ ...appReal, authType: 2147483648 }]).success,
    ).toBe(false);
    expect(BaseApiRegAppRowsSchema.safeParse(null).success).toBe(false);
    expect(BaseApiRegAppRowsSchema.safeParse({}).success).toBe(false);
    expect(AuthAppRowSchema.safeParse(appReal).success).toBe(true);
  });
});

describe('vòng 34 S4 — nối route + lỗi tiếng Việt có dấu', () => {
  it('route applications nối BaseApiRegAppRowsSchema (chốt tầng mảng ở đường thật)', () => {
    const route = readFileSync(
      join(process.cwd(), 'src/app/api/applications/route.ts'),
      'utf8',
    );
    expect(route).toContain('BaseApiRegAppRowsSchema');
    expect(route).toContain('GetRegAppList');
  });

  it('lỗi BAD_SCHEMA hiện 502 tiếng Việt có dấu qua catalogError, không tổng giả', async () => {
    const res = catalogError(
      new ApiError('Dữ liệu trả về không đúng định dạng', {
        code: 'BAD_SCHEMA',
        status: 502,
      }),
      'danh sách ứng dụng hệ thống',
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; error: string; kind: string };
    expect(body.ok).toBe(false);
    expect(body.error).toBe('Không tải được danh sách ứng dụng hệ thống');
    expect(body.kind).toBe('UPSTREAM');
  });
});
