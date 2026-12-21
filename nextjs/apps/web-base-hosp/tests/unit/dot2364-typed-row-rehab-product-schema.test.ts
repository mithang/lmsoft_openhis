import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2364 (partial-fix316, verify356): nhóm đồng nhất tiếp theo trong
 * 42 action kind 'row' entity còn record lỏng — 6 GetFormJson trong
 * BaseController.RehabProduct.cs (HOSP.API):
 * - RehabChargeClassification: repo GetRehabChargeClassificationEntity
 *   (IQueryable OrganizeId==Org && sfflId==key, FirstOrDefault) ->
 *   RehabChargeClassificationEntity hoặc null.
 * - RehabChargeItem: RehabilitationDmnService.GetRehabChargeItemEntity
 *   (SQL kf_sfxm.* + sffl.Name sfflName, OrganizeId/sfxmId) ->
 *   RehabChargeItemVO (= RehabChargeItemEntity + sfflName) hoặc null.
 * - RehabChargeItemComparison: GetRehabChargeItemComparisonEntity
 *   (SQL select đúng 8 cột, LEFT JOIN) -> RehabChargeItemComparisonVO
 *   hoặc null; cột join (kfsfxmName/xtsfxmName/xtsfxm_duration/dj)
 *   null thật khi không khớp.
 * - ProductType/ProductUnit/ProductCrkfs: FindEntity(Id==key) ->
 *   WzTypeEntity/WzUnitEntity/WzCrkfsEntity hoặc null.
 * Entity/VO (Domain/Entity + ValueObjects/Rehabilitation): PK string
 * (sfflId/sfxmId/sfxmdzId/Id — query equality theo khóa nên dòng trả
 * về PK không trắng; không thấy -> data null), OrganizeId Rehab string
 * không trắng (Org(r) throw khi trắng, query equality), string còn
 * lại nhận null/trắng thật (dw/remark/parentId/py null thật theo probe
 * DB; mẫu catalog dot-2235), CreateTime DateTime non-nullable (chuỗi
 * không trắng, Newtonsoft "yyyy-MM-dd HH:mm:ss", không bỏ null nên mọi
 * property luôn có mặt), LastModifyTime DateTime?, px/duration/
 * xtsfxm_duration int?, CollectionMethod int, dj decimal?.
 * Trước đây BaseRowSchema record lỏng cho {}/{sfflId:1}/{zt:1}... qua
 * BFF như bản ghi thật, form sửa mở trên dữ liệu giả. Nay typed theo
 * action, fail-closed BAD_SCHEMA; data null envelope và lỗi 40004 giữ
 * nguyên; 'row' entity khác không đổi (residual riêng).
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
    'RehabChargeClassification_GetFormJson',
    {
      sfflId: 'f1',
      OrganizeId: 'org-1',
      Code: 'PHCN',
      Name: 'Phục hồi',
      py: 'PH',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'RehabChargeItem_GetFormJson',
    {
      sfxmId: 'i1',
      OrganizeId: 'org-1',
      dw: null,
      CollectionMethod: 1,
      Code: 'HM01',
      Name: 'Vận động trị liệu',
      sfflCode: 'PHCN',
      py: null,
      duration: null,
      ...AUDIT,
      px: null,
      sfflName: 'Phục hồi',
    },
  ],
  [
    'RehabChargeItemComparison_GetFormJson',
    {
      OrganizeId: 'org-1',
      sfxmdzId: 'd1',
      kfsfxmName: 'Vận động trị liệu',
      kfsfxmCode: 'HM01',
      xtsfxmName: null,
      xtsfxmCode: 'XT01',
      xtsfxm_duration: null,
      dj: null,
    },
  ],
  [
    'ProductType_GetFormJson',
    { Id: 't1', parentId: null, name: 'Vật tư', remark: null, px: null, ...AUDIT },
  ],
  [
    'ProductUnit_GetFormJson',
    { Id: 'u1', name: 'Cái', remark: null, ...AUDIT },
  ],
  [
    'ProductCrkfs_GetFormJson',
    { Id: 'c1', crkfsmc: 'Nhập kho', crkbz: '0', ...AUDIT },
  ],
];

describe('dot-2364 typed row schema cho 6 GetFormJson Rehab/Product', () => {
  it('entity/VO đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy: Code/Name/py/zt/CreatorCode null, zt '0', dj thập
    // phân, duration/px nguyên — hợp lệ theo kiểu entity/VO, giữ nguyên.
    const legacyItem = {
      ...VALID[1][1],
      Code: null,
      Name: '',
      zt: '0',
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      duration: 30,
      px: 2,
      sfflName: null,
    };
    await expect(callRow('RehabChargeItem_GetFormJson', legacyItem)).resolves.toEqual(legacyItem);
    const comparison = { ...VALID[2][1], xtsfxm_duration: 45, dj: 150000.5 };
    await expect(
      callRow('RehabChargeItemComparison_GetFormJson', comparison),
    ).resolves.toEqual(comparison);
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('ProductUnit_GetFormJson', { ...VALID[4][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ Id: 'u1', extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['RehabChargeClassification_GetFormJson', {}],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], sfflId: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], sfflId: null }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], sfflId: '  ' }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], OrganizeId: '' }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], Code: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], py: { x: 1 } }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['RehabChargeClassification_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['RehabChargeItem_GetFormJson', {}],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], CollectionMethod: '1' }],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], CollectionMethod: null }],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], CollectionMethod: 1.5 }],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], dw: 5 }],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], duration: '30' }],
      ['RehabChargeItem_GetFormJson', { ...VALID[1][1], sfflName: true }],
      // Thiếu field VO luôn serialize (Newtonsoft không bỏ null).
      ['RehabChargeItem_GetFormJson', { sfxmId: 'i1', OrganizeId: 'org-1' }],
      ['RehabChargeItemComparison_GetFormJson', {}],
      ['RehabChargeItemComparison_GetFormJson', { ...VALID[2][1], dj: '150000' }],
      ['RehabChargeItemComparison_GetFormJson', { ...VALID[2][1], dj: Number.NaN }],
      ['RehabChargeItemComparison_GetFormJson', { ...VALID[2][1], xtsfxm_duration: 1.5 }],
      ['RehabChargeItemComparison_GetFormJson', { ...VALID[2][1], kfsfxmName: 5 }],
      ['ProductType_GetFormJson', {}],
      ['ProductType_GetFormJson', { ...VALID[3][1], Id: 1 }],
      ['ProductType_GetFormJson', { ...VALID[3][1], parentId: 2 }],
      ['ProductType_GetFormJson', { ...VALID[3][1], px: 1.5 }],
      ['ProductUnit_GetFormJson', { ...VALID[4][1], name: true }],
      ['ProductUnit_GetFormJson', { ...VALID[4][1], CreateTime: '  ' }],
      ['ProductUnit_GetFormJson', { ...VALID[4][1], LastModifyTime: 5 }],
      ['ProductCrkfs_GetFormJson', { ...VALID[5][1], crkbz: 0 }],
      ['ProductCrkfs_GetFormJson', { ...VALID[5][1], zt: false }],
      ['ProductCrkfs_GetFormJson', { Id: 'c1', crkfsmc: 'Nhập kho' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('ProductType_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('RehabChargeItem_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('RehabChargeClassification_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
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
