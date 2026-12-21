import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2368 (partial-fix320, verify360): nhóm Charge/Frequency
 * (7 action) trong 26 action kind 'row' entity còn record lỏng —
 * BaseController.Settlement.cs (HOSP.API):
 * - ChargeCategory_GetFormJson (:105): ScopeOrg="*" ->
 *   SysChargeCategoryBaseRepo.GetForm (xt_sfdl_base), còn lại
 *   SysChargeCategoryRepo.GetForm (xt_sfdl); hai entity trùng hệt
 *   field, GetForm = FindEntity(KeyInt) hoặc null.
 * - SysChargeClassification_GetFormJson (:243): GetForm =
 *   FindEntity(KeyInt) -> SysChargeClassificationEntity (xt_sffl;
 *   bảng vắng trong demo DB nên live hiện lỗi envelope, schema
 *   vẫn theo entity) hoặc null.
 * - SysChargeItem_GetFormJson (:291): ScopeOrg="*" ->
 *   SysChargeItemBaseRepo (xt_sfxm_Base), còn lại SysChargeItemRepo
 *   (xt_sfxm); hai entity trùng hệt field, FindEntity hoặc null.
 * - SysChargeCategoryTypeRelation_GetFormJson (:404):
 *   FindEntity(Key(r)) -> SysChargeCategoryTypeRelationEntity
 *   (xt_sfdl_lx); Key=P trim bỏ khóa trắng nên Id không trắng.
 * - SysMedicalOrderFrequency_GetFormJson (:443):
 *   GetOrderFrequencyEntity(KeyInt, ScopeOrg) WHERE OrganizeId =
 *   ScopeOrg (Org throw khi trắng, "*" hợp lệ) AND yzpcId = key
 *   -> SysMedicalOrderFrequencyEntity (xt_yzpc) hoặc null.
 * - SysAgriInsuranceChargeCategory_GetFormJson (:505) /
 *   SysMedicalRecordChargeCategory_GetFormJson (:548): GetForm =
 *   FindEntity(KeyInt) -> entity xt_nbsfdl / xt_basfdl hoặc null.
 * FindEntity chỉ query PK, không lọc OrganizeId nên OrganizeId
 * các action đó giữ nullable bảo thủ; riêng Frequency OrganizeId
 * không trắng. Kiểu entity: PK int (dlId/flId/sfxmId/yzpcId),
 * zxcs/zxzq int non-nullable, dj/zfbl decimal non-nullable hữu
 * hạn (cột DB nullable -> null map 0), sn/cxjje decimal?, ParentId/
 * dllb/duration/dwjls/jjcl/px int?, LastModifyTime/LastYBUploadTime
 * DateTime?, string còn lại null/trắng thật (probe DB read-only:
 * xt_sfdl ParentId/px null 58/58, LastModifyTime null 41/58,
 * zt '0' 1 dòng; xt_sfxm cxjje/duration/LastYBUploadTime null
 * 5854/5854, dj min 0, zfbl max 1; xt_sfdl_lx px null 47/47;
 * xt_yzpc px null 49/49; mẫu dot-2235), CreateTime DateTime
 * non-nullable chuỗi không trắng (Newtonsoft không bỏ null nên
 * mọi property luôn có mặt). Trước đây BaseRowSchema record lỏng
 * cho {}/{dlId:"1"}/{zt:1} qua BFF như bản ghi thật, form sửa mở
 * trên dữ liệu giả. Nay typed theo action, fail-closed
 * BAD_SCHEMA; data null envelope và lỗi 40004 giữ nguyên; 'row'
 * entity khác không đổi.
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
  process.env.SVC_NEXTJS_PASSWORD = 'svc-test-password';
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
    'ChargeCategory_GetFormJson',
    {
      dlId: 1,
      dlCode: 'DL01',
      dlmc: 'Thuốc',
      OrganizeId: 'org-1',
      mzzybz: '0',
      mzprintreportcode: null,
      mzprintbillcode: null,
      py: 'T',
      ...AUDIT,
      px: null,
      ParentId: null,
      reportdlcode: null,
      dllb: 1,
      fjCode: null,
      fjmc: null,
      sn: null,
    },
  ],
  [
    'SysChargeClassification_GetFormJson',
    {
      flId: 2,
      flCode: 'FL01',
      flmc: 'Phân loại 1',
      OrganizeId: 'org-1',
      py: 'PL',
      ParentId: null,
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysChargeItem_GetFormJson',
    {
      sfxmId: 3,
      sfxmCode: 'XM01',
      sfxmmc: 'Khám bệnh',
      sfdlCode: 'DL01',
      badlCode: null,
      nbdlCode: null,
      OrganizeId: 'org-1',
      py: 'KB',
      dw: 'lần',
      dj: 50000,
      flCode: null,
      zfbl: 1,
      zfxz: null,
      mzzybz: '1',
      ssbz: null,
      tsbz: null,
      sfbz: null,
      ybdm: null,
      wjdm: null,
      CreatorCode: '000000',
      CreateTime: '2026-12-01 08:00:00',
      LastModifyTime: null,
      LastModifierCode: null,
      px: null,
      zt: '1',
      duration: null,
      bz: null,
      dwjls: null,
      jjcl: null,
      zxks: null,
      gg: null,
      LastYBUploadTime: null,
      ssdj: null,
      sqlx: null,
      ybbz: null,
      xnhybdm: null,
      gjybdm: null,
      cxjje: null,
      pzwh: null,
      sccj: null,
      gjybmc: null,
      iswzsame: null,
    },
  ],
  [
    'SysChargeCategoryTypeRelation_GetFormJson',
    {
      Id: 'rel-1',
      OrganizeId: 'org-1',
      Type: '1',
      dlCode: 'DL01',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysMedicalOrderFrequency_GetFormJson',
    {
      yzpcId: 4,
      yzpcCode: 'QD',
      yzpcmc: 'Ngày 1 lần',
      zxcs: 1,
      zxzq: 1,
      zxzqdw: '1',
      zbz: '1',
      zxsj: '08:00',
      OrganizeId: '*',
      ...AUDIT,
      px: null,
      yzpcmcsm: null,
    },
  ],
  [
    'SysAgriInsuranceChargeCategory_GetFormJson',
    {
      dlId: 5,
      dlCode: 'NB01',
      dlmc: 'Nông nghiệp 1',
      OrganizeId: 'org-1',
      py: 'NN',
      mzzybz: '0',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'SysMedicalRecordChargeCategory_GetFormJson',
    {
      dlId: 6,
      dlCode: 'BA01',
      dlmc: 'Bệnh án 1',
      OrganizeId: 'org-1',
      py: 'BA',
      ...AUDIT,
      px: null,
    },
  ],
];

describe('dot-2368 typed row schema cho Charge/Frequency', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy: OrganizeId null (FindEntity không lọc Org),
    // string trắng, zt '0', sn/dj/zfbl 0, px nguyên — hợp lệ
    // theo kiểu entity.
    const legacyCategory = {
      ...VALID[0][1],
      OrganizeId: null,
      py: '',
      CreatorCode: null,
      CreateTime: '0001-01-01 00:00:00',
      LastModifyTime: '2026-12-02 09:30:00',
      LastModifierCode: '000000',
      zt: '0',
      px: 2,
      ParentId: 1,
      sn: 0,
    };
    await expect(callRow('ChargeCategory_GetFormJson', legacyCategory)).resolves.toEqual(
      legacyCategory,
    );
    await expect(
      callRow('SysChargeItem_GetFormJson', {
        ...VALID[2][1],
        dj: 0,
        zfbl: 0.5,
        cxjje: 1000.25,
        duration: 30,
        LastYBUploadTime: '2026-12-02 09:30:00',
      }),
    ).resolves.toMatchObject({ dj: 0, zfbl: 0.5, cxjje: 1000.25 });
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('SysMedicalRecordChargeCategory_GetFormJson', {
        ...VALID[6][1],
        extraCol: 'x',
      }),
    ).resolves.toMatchObject({ dlId: 6, extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['ChargeCategory_GetFormJson', {}],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], dlId: '1' }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], dlId: null }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], dlId: 1.5 }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], dlmc: 5 }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], mzzybz: true }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], ParentId: '1' }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], dllb: 1.5 }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], sn: '0' }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], px: '1' }],
      ['ChargeCategory_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['ChargeCategory_GetFormJson', { dlId: 1, dlCode: 'DL01' }],
      ['SysChargeClassification_GetFormJson', {}],
      ['SysChargeClassification_GetFormJson', { ...VALID[1][1], flId: '2' }],
      ['SysChargeClassification_GetFormJson', { ...VALID[1][1], flmc: 5 }],
      ['SysChargeClassification_GetFormJson', { ...VALID[1][1], ParentId: true }],
      ['SysChargeClassification_GetFormJson', { flId: 2, flCode: 'FL01' }],
      ['SysChargeItem_GetFormJson', {}],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], sfxmId: '3' }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], sfxmmc: 5 }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], dj: '50000' }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], dj: null }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], zfbl: null }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], cxjje: '1' }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], duration: 1.5 }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], LastYBUploadTime: 5 }],
      ['SysChargeItem_GetFormJson', { ...VALID[2][1], zt: 1 }],
      ['SysChargeItem_GetFormJson', { sfxmId: 3, sfxmCode: 'XM01' }],
      ['SysChargeCategoryTypeRelation_GetFormJson', {}],
      ['SysChargeCategoryTypeRelation_GetFormJson', { ...VALID[3][1], Id: null }],
      ['SysChargeCategoryTypeRelation_GetFormJson', { ...VALID[3][1], Id: '  ' }],
      ['SysChargeCategoryTypeRelation_GetFormJson', { ...VALID[3][1], Id: 5 }],
      ['SysChargeCategoryTypeRelation_GetFormJson', { ...VALID[3][1], Type: 1 }],
      ['SysChargeCategoryTypeRelation_GetFormJson', { Id: 'rel-1', dlCode: 'DL01' }],
      ['SysMedicalOrderFrequency_GetFormJson', {}],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], yzpcId: '4' }],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], zxcs: '1' }],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], zxcs: null }],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], zxzq: 1.5 }],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], OrganizeId: null }],
      ['SysMedicalOrderFrequency_GetFormJson', { ...VALID[4][1], OrganizeId: '  ' }],
      ['SysMedicalOrderFrequency_GetFormJson', { yzpcId: 4, yzpcCode: 'QD' }],
      ['SysAgriInsuranceChargeCategory_GetFormJson', {}],
      ['SysAgriInsuranceChargeCategory_GetFormJson', { ...VALID[5][1], dlId: '5' }],
      ['SysAgriInsuranceChargeCategory_GetFormJson', { ...VALID[5][1], mzzybz: 0 }],
      ['SysAgriInsuranceChargeCategory_GetFormJson', { dlId: 5, dlCode: 'NB01' }],
      ['SysMedicalRecordChargeCategory_GetFormJson', {}],
      ['SysMedicalRecordChargeCategory_GetFormJson', { ...VALID[6][1], dlId: null }],
      ['SysMedicalRecordChargeCategory_GetFormJson', { ...VALID[6][1], zt: false }],
      ['SysMedicalRecordChargeCategory_GetFormJson', { dlId: 6, dlCode: 'BA01' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('ChargeCategory_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('SysChargeItem_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('SysMedicalOrderFrequency_GetFormJson', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(
      callBase('SysChargeClassification_GetFormJson', {}, CTX, 'row'),
    ).rejects.toThrowError('Mã tổ chức không được để trống.');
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
