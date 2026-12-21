import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2365 (partial-fix317, verify357): nhóm đồng nhất tiếp theo trong
 * 36 action kind 'row' entity còn record lỏng — 4 action còn lại của
 * BaseController.Catalog.cs (HOSP.API) chưa typed:
 * - SysTCMSyndrome_GetFormJson (:177): FindEntity(KeyInt(r)) ->
 *   SysTCMSyndromeEntity (xt_zyzh) hoặc null.
 * - SysGlobalConfig_GetFormJson (:212): repo.GetForm(Key(r)) =
 *   FindEntity(Id) -> SysGlobalConfigEntity hoặc null; P(r) trim và
 *   bỏ khóa trắng nên dòng trả về Id không trắng.
 * - SysDiagnosis_GetFormJson (:343): FindEntity(KeyInt(r)) ->
 *   SysDiagnosisEntity (xt_zd) hoặc null.
 * - SysDiagnosis_SurgeryUpGetGridJson (:333): KeyInt có giá trị mới
 *   FindEntity -> SurgeryEntity (xt_ssm) hoặc null.
 * FindEntity (RepositoryBase.cs:61) chỉ query PK = @pk, KHÔNG lọc
 * OrganizeId, nên OrganizeId TCM/Diagnosis giữ nullable bảo thủ
 * (dòng dùng chung '*' / legacy). Entity: PK int (zhId/zdId/id),
 * string còn lại null/trắng thật (probe DB: xt_zd icd10fjm/wb/px/
 * gjybdm/zdCode_yb null 37781/37781, mxb null 37188, ybnhlx null
 * 2199; mẫu dot-2235), CreateTime DateTime non-nullable (chuỗi
 * không trắng, Newtonsoft "yyyy-MM-dd HH:mm:ss", không bỏ null nên
 * mọi property luôn có mặt), LastModifyTime DateTime?, px int?,
 * Surgery ssjb int + zt bool non-nullable (cột DB nullable -> SqlSugar
 * default 0/false, không bao giờ null/chuỗi), Surgery không có field
 * audit. Trước đây BaseRowSchema record lỏng cho {}/{zhId:"1"}/
 * {zt:"1"} (Surgery) qua BFF như bản ghi thật, form sửa mở trên dữ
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
    'SysTCMSyndrome_GetFormJson',
    {
      zhId: 7,
      OrganizeId: '*',
      zhCode: 'ZH01',
      zhmc: 'Khí hư',
      py: 'KH',
      wb: null,
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysGlobalConfig_GetFormJson',
    {
      Id: 'cfg-1',
      Name: 'Tham số mẫu',
      Code: 'CFG01',
      Value: '1',
      Memo: null,
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysDiagnosis_GetFormJson',
    {
      zdId: 11,
      OrganizeId: 'org-1',
      zdCode: 'A00',
      zdmc: 'Tả',
      icd10: 'A00',
      icd10fjm: null,
      py: 'T',
      wb: null,
      ...AUDIT,
      px: null,
      zdlx: '1',
      ybnhlx: null,
      gjybdm: null,
      zdCode_yb: null,
      zdmc_yb: null,
      mxb: null,
    },
  ],
  [
    'SysDiagnosis_SurgeryUpGetGridJson',
    {
      id: 3,
      ssm: 'SS01',
      ssmc: 'Cắt ruột thừa',
      ssjb: 2,
      sslx: '3',
      sslxmc: 'Phẫu thuật',
      pym: 'CRT',
      zt: true,
      ssm_yb: null,
      ssmc_yb: null,
    },
  ],
];

describe('dot-2365 typed row schema cho 4 action Catalog còn lại', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật, zt 0 và Surgery zt false', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy: string/CreatorCode/zt null, zt '0', OrganizeId null
    // (FindEntity không lọc Org), px nguyên — hợp lệ theo kiểu entity.
    const legacyDiagnosis = {
      ...VALID[2][1],
      OrganizeId: null,
      icd10: '',
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: 2,
      mxb: '1',
    };
    await expect(callRow('SysDiagnosis_GetFormJson', legacyDiagnosis)).resolves.toEqual(
      legacyDiagnosis,
    );
    // Surgery cột DB null -> ssjb 0 / zt false (default SqlSugar).
    const legacySurgery = { ...VALID[3][1], ssjb: 0, zt: false, ssm: null, pym: '' };
    await expect(callRow('SysDiagnosis_SurgeryUpGetGridJson', legacySurgery)).resolves.toEqual(
      legacySurgery,
    );
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('SysGlobalConfig_GetFormJson', { ...VALID[1][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ Id: 'cfg-1', extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['SysTCMSyndrome_GetFormJson', {}],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], zhId: '7' }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], zhId: null }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], zhId: 1.5 }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], OrganizeId: 5 }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], wb: true }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['SysTCMSyndrome_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['SysGlobalConfig_GetFormJson', {}],
      ['SysGlobalConfig_GetFormJson', { ...VALID[1][1], Id: 1 }],
      ['SysGlobalConfig_GetFormJson', { ...VALID[1][1], Id: null }],
      ['SysGlobalConfig_GetFormJson', { ...VALID[1][1], Id: '  ' }],
      ['SysGlobalConfig_GetFormJson', { ...VALID[1][1], Value: 1 }],
      ['SysGlobalConfig_GetFormJson', { ...VALID[1][1], Memo: { x: 1 } }],
      ['SysGlobalConfig_GetFormJson', { Id: 'cfg-1', Name: 'Tham số mẫu' }],
      ['SysDiagnosis_GetFormJson', {}],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], zdId: '11' }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], icd10: 5 }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], mxb: 1 }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], zt: false }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], px: 1.5 }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], CreateTime: '  ' }],
      ['SysDiagnosis_GetFormJson', { ...VALID[2][1], LastModifyTime: 5 }],
      ['SysDiagnosis_SurgeryUpGetGridJson', {}],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], id: '3' }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], ssjb: '2' }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], ssjb: null }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], ssjb: 1.5 }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], zt: '1' }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], zt: 1 }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], zt: null }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { ...VALID[3][1], sslx: 3 }],
      ['SysDiagnosis_SurgeryUpGetGridJson', { id: 3, ssm: 'SS01' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('SysDiagnosis_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('SysDiagnosis_SurgeryUpGetGridJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Tham số keyValue không đúng định dạng số.', data: null };
    await expect(callBase('SysTCMSyndrome_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Tham số keyValue không đúng định dạng số.',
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
