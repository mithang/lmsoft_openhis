import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2367 (partial-fix319, verify359): nhóm Pharmacy (3 action)
 * trong 29 action kind 'row' entity còn record lỏng —
 * BaseController.Pharmacy.cs (HOSP.API):
 * - PharmacyDepartment_GetFormJson (:247): ISysPharmacyDepartmentRepo
 *   .FindEntity(KeyInt(r)) -> SysPharmacyDepartmentEntity (xt_yfbm)
 *   hoặc null.
 * - PharmacyDepartment_GetOpenMedicineFormJson (:279):
 *   ISysPharmacyDepartmentOpenMedicineRepo.FindEntity(Key(r)) ->
 *   SysPharmacyDepartmentOpenMedicineEntity (xt_yfbm_yp) hoặc null;
 *   Key(r)=P(r) trim, bỏ khóa trắng nên Id trả về không trắng.
 * - PharmacyWindow_GetFormJson (:317): ISysPharmacyWindowRepo
 *   .FindEntity(KeyInt(r)) -> SysPharmacyWindowEntity (xt_yfck)
 *   hoặc null.
 * FindEntity (RepositoryBase.cs) chỉ query PK = @pk, KHÔNG lọc
 * OrganizeId nên OrganizeId giữ nullable bảo thủ. Entity: PK int
 * (yfbmId/yfckId), Id OpenMedicine string không trắng, yjbmjb byte
 * non-nullable (0..255, không siết enum 1/2 của form), string còn
 * lại null/trắng thật (probe DB read-only: xt_yfbm jsfs/px null 4/4;
 * xt_yfbm_yp px null 17/17, LastModifyTime null 10/17; xt_yfck
 * yfbmCode/pfyms/kqbz/px null 4/4; mẫu dot-2235), CreateTime
 * DateTime non-nullable (chuỗi không trắng, Newtonsoft không bỏ
 * null nên mọi property luôn có mặt), LastModifyTime DateTime?,
 * px int?. Trước đây BaseRowSchema record lỏng cho {}/{yfbmId:"1"}/
 * {zt:1} qua BFF như bản ghi thật, form sửa mở trên dữ liệu giả.
 * Nay typed theo action, fail-closed BAD_SCHEMA; data null envelope
 * và lỗi 40004 giữ nguyên; 'row' entity khác không đổi.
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
    'PharmacyDepartment_GetFormJson',
    {
      yfbmId: 1,
      yfbmCode: 'YF01',
      yfbmmc: 'Khoa dược',
      OrganizeId: 'org-1',
      ksCode: 'KS01',
      ynwbz: '1',
      yjbmjb: 1,
      fybz: '1',
      mzzybz: '3',
      jsfs: null,
      py: 'KD',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'PharmacyDepartment_GetOpenMedicineFormJson',
    {
      Id: 'om-1',
      yfbmCode: 'YF01',
      dlCode: 'DL01',
      OrganizeId: 'org-1',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'PharmacyWindow_GetFormJson',
    {
      yfckId: 2,
      yfckCode: 'CK01',
      yfckmc: 'Cửa sổ 1',
      OrganizeId: 'org-1',
      yfbmCode: null,
      pfyms: null,
      kqbz: null,
      ...AUDIT,
      px: null,
    },
  ],
];

describe('dot-2367 typed row schema cho Pharmacy', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy: OrganizeId null (FindEntity không lọc Org),
    // string trắng, zt '0', yjbmjb 0/255 (byte, không siết enum),
    // px nguyên — hợp lệ theo kiểu entity.
    const legacyDept = {
      ...VALID[0][1],
      OrganizeId: null,
      py: '',
      yjbmjb: 0,
      jsfs: '1',
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: 2,
    };
    await expect(callRow('PharmacyDepartment_GetFormJson', legacyDept)).resolves.toEqual(
      legacyDept,
    );
    await expect(
      callRow('PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: 255 }),
    ).resolves.toMatchObject({ yjbmjb: 255 });
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('PharmacyWindow_GetFormJson', { ...VALID[2][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ yfckId: 2, extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['PharmacyDepartment_GetFormJson', {}],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yfbmId: '1' }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yfbmId: null }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yfbmId: 1.5 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yfbmCode: 5 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], ynwbz: true }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: '1' }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: null }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: 256 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: -1 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], yjbmjb: 1.5 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['PharmacyDepartment_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['PharmacyDepartment_GetFormJson', { yfbmId: 1, yfbmCode: 'YF01' }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', {}],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], Id: null }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], Id: '  ' }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], Id: 5 }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], dlCode: 5 }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], zt: false }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], px: 1.5 }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { ...VALID[1][1], CreateTime: '  ' }],
      ['PharmacyDepartment_GetOpenMedicineFormJson', { Id: 'om-1', yfbmCode: 'YF01' }],
      ['PharmacyWindow_GetFormJson', {}],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], yfckId: '2' }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], yfckId: null }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], yfckmc: 5 }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], pfyms: true }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], kqbz: 1 }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], zt: 1 }],
      ['PharmacyWindow_GetFormJson', { ...VALID[2][1], LastModifyTime: 5 }],
      ['PharmacyWindow_GetFormJson', { yfckId: 2, yfckCode: 'CK01' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('PharmacyDepartment_GetFormJson', null)).resolves.toBeNull();
    await expect(
      callRow('PharmacyDepartment_GetOpenMedicineFormJson', null),
    ).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('PharmacyWindow_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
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
