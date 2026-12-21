import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2366 (partial-fix318, verify358): nhóm Ward/Room/Bed trong 32
 * action kind 'row' entity còn record lỏng — BaseController
 * .Settlement.cs (HOSP.API):
 * - Ward_GetFormJson (:751): ISysWardRepo.FindEntity(KeyInt(r)) ->
 *   SysWardEntity (xt_bq) hoặc null.
 * - SysWardRoom_GetFormJson (:786): ISysWardRoomRepo.FindEntity
 *   (KeyInt(r)) -> SysWardRoomEntity (xt_bf) hoặc null.
 * - SysWardBed_GetFormJson (:842): ISysWardBedDmnService
 *   .GetWardBedList(KeyInt(r,"cwId","keyValue"), Org(r))
 *   .FirstOrDefault() -> SysWardBedVO (xt_cw + bqmc/bfNo LEFT JOIN)
 *   hoặc null; cwId vắng/<=0 thì không lọc cwId, trả giường đầu tiên
 *   của Org (hành vi gốc giữ nguyên, schema vẫn entity).
 * FindEntity (RepositoryBase.cs:61) chỉ query PK = @pk, KHÔNG lọc
 * OrganizeId nên OrganizeId Ward/Room giữ nullable bảo thủ; riêng Bed
 * WHERE cw.OrganizeId=@orgId với Org(r) throw khi trắng + trim nên
 * OrganizeId không trắng. Entity/VO: PK int (bqId/bfId/cwId), string
 * còn lại null/trắng thật (probe DB read-only: xt_bq kzr_gh/hsz_gh/
 * kfzlsz_gh/px null 3/3; xt_bf bz/px null 5/5; xt_cw cwf/px null
 * 20/20; mẫu dot-2235), CreateTime DateTime non-nullable (chuỗi
 * không trắng, Newtonsoft không bỏ null nên mọi property luôn có
 * mặt), LastModifyTime DateTime?, px int?, Bed sfzy bool? (SQL
 * GetWardBedList không select sfzy nên luôn null ở action này, vẫn
 * khai đúng kiểu entity). Trước đây BaseRowSchema record lỏng cho
 * {}/{bqId:"1"}/{zt:1} qua BFF như bản ghi thật, form sửa mở trên dữ
 * liệu giả. Nay typed theo action, fail-closed BAD_SCHEMA; data null
 * envelope và lỗi 40004 giữ nguyên; 'row' entity khác không đổi.
 */

const CTX: BaseCallContext = {
  identity: { userCode: '000000', userName: 'Quản trị' },
  organizeId: 'org-1',
};

let nextData: unknown = null;
let nextEnvelope: Record<string, unknown> | null = null;

beforeEach(() => {
  process.env.HOSP_API_URL = 'http://127.0.0.1:5333';
  process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
  process.env.SVC_NEXTJS_PASSWORD = 'svc-pass-test';
  nextEnvelope = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () =>
        String(url).includes('/api/Auth/GetToken')
          ? { code: 10000, sub_msg: null, data: { token: 'tok-test' } }
          : (nextEnvelope ?? { code: 10000, sub_msg: null, data: nextData }),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function callRow(action: string, data: unknown): Promise<unknown> {
  nextData = data;
  return callBase(action, {}, CTX, 'row');
}

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
};

const VALID: Array<[string, Record<string, unknown>]> = [
  [
    'Ward_GetFormJson',
    {
      bqId: 1,
      bqCode: 'BQ01',
      bqmc: 'Khu nội',
      OrganizeId: 'org-1',
      py: 'KN',
      ...AUDIT,
      px: null,
      kzr_gh: null,
      hsz_gh: null,
      kfzlsz_gh: null,
    },
  ],
  [
    'SysWardRoom_GetFormJson',
    {
      bfId: 2,
      OrganizeId: 'org-1',
      bfCode: 'BF01',
      bfNo: '101',
      bqCode: 'BQ01',
      ksCode: 'KS01',
      bz: null,
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysWardBed_GetFormJson',
    {
      cwId: 3,
      OrganizeId: 'org-1',
      cwCode: 'CW01',
      cwmc: 'Giường 1',
      bqCode: 'BQ01',
      jcbz: '0',
      cwf: null,
      djyyjsf: null,
      bszlf: null,
      yymjkqjhf: null,
      ...AUDIT,
      px: null,
      bfCode: 'BF01',
      cwlx: '3',
      sfzy: null,
      cwdj: '1',
      bqmc: 'Khu nội',
      bfNo: '101',
    },
  ],
];

describe('dot-2366 typed row schema cho Ward/Room/Bed', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật, zt 0 và join null', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy Ward: OrganizeId null (FindEntity không lọc Org),
    // string trắng, zt '0', px nguyên — hợp lệ theo kiểu entity.
    const legacyWard = {
      ...VALID[0][1],
      OrganizeId: null,
      py: '',
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: 2,
      kzr_gh: '000001',
    };
    await expect(callRow('Ward_GetFormJson', legacyWard)).resolves.toEqual(legacyWard);
    // Bed LEFT JOIN không khớp: bqmc/bfNo null; sfzy bool thật nếu
    // backend sau này select cột này.
    const bedNoJoin = { ...VALID[2][1], bqmc: null, bfNo: null, bfCode: null, sfzy: true };
    await expect(callRow('SysWardBed_GetFormJson', bedNoJoin)).resolves.toEqual(bedNoJoin);
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('SysWardRoom_GetFormJson', { ...VALID[1][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ bfId: 2, extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['Ward_GetFormJson', {}],
      ['Ward_GetFormJson', { ...VALID[0][1], bqId: '1' }],
      ['Ward_GetFormJson', { ...VALID[0][1], bqId: null }],
      ['Ward_GetFormJson', { ...VALID[0][1], bqId: 1.5 }],
      ['Ward_GetFormJson', { ...VALID[0][1], bqCode: 5 }],
      ['Ward_GetFormJson', { ...VALID[0][1], kzr_gh: true }],
      ['Ward_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['Ward_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['Ward_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['Ward_GetFormJson', { bqId: 1, bqCode: 'BQ01' }],
      ['SysWardRoom_GetFormJson', {}],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], bfId: '2' }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], bfNo: 101 }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], ksCode: { x: 1 } }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], zt: false }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], px: 1.5 }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], CreateTime: '  ' }],
      ['SysWardRoom_GetFormJson', { ...VALID[1][1], LastModifyTime: 5 }],
      ['SysWardBed_GetFormJson', {}],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], cwId: '3' }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], cwId: null }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], OrganizeId: null }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], OrganizeId: '  ' }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], OrganizeId: 5 }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], jcbz: 0 }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], cwf: 150000 }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], sfzy: '1' }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], sfzy: 1 }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], bqmc: 5 }],
      ['SysWardBed_GetFormJson', { ...VALID[2][1], zt: 1 }],
      ['SysWardBed_GetFormJson', { cwId: 3, cwCode: 'CW01' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('Ward_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('SysWardBed_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('SysWardBed_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Mã tổ chức không được để trống.',
    );
    nextEnvelope = null;
    // dot-2372: Application_GetFormJson đã typed (52/52 'row'
    // typed) nên ví dụ dùng entity đủ 8 property đúng spec.
    // dot-2370: Duty_GetFormJson đã typed theo entity nên ví dụ
    // lỏng chuyển sang Role_GetFormJson (chưa typed).
    // dot-2371: Role_GetFormJson đã typed theo entity nên ví dụ
    // dot-2372: Application_GetFormJson đã typed (52/52 'row'
    // typed) nên ví dụ dùng entity đủ 8 property đúng spec.
    await expect(
      callRow('Application_GetFormJson', {
        Id: 'app-1',
        Name: 'Ứng dụng',
        Host: null,
        CreatorCode: '000000',
        CreateTime: '2026-12-01 08:00:00',
        LastModifyTime: null,
        LastModifierCode: null,
        zt: '1',
      }),
    ).resolves.toMatchObject({ Id: 'app-1', Name: 'Ứng dụng', zt: '1' });
  });
});
