import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2369 (partial-fix321, verify361): nhóm SysMedicine trong 19
 * action kind 'row' entity còn record lỏng —
 * BaseController.Pharmacy.cs / BaseController.Settlement.cs
 * (HOSP.API):
 * - SysMedicine_GetFormJson (:62): KeyInt -> ISysMedicineDmnService
 *   .GetFormJson(ypId) SQL xt_yp LEFT JOIN xt_ypsx/xt_sfdl/xt_ypjx/
 *   xt_ypfl/xt_ypyf WHERE x.ypId=@ypId -> SysMedicineVO (94
 *   property; cột không select giữ default null/0, Newtonsoft
 *   không bỏ null nên mọi property luôn có mặt) hoặc null. Không
 *   lọc OrganizeId nên OrganizeId giữ nullable bảo thủ; CreateTime
 *   của VO là DateTime? nên nullable (khác entity audit thường).
 * - SysMedicine_GetKssById (:129): ISysMedicineAntibioticInfoRepo
 *   .GetKssInfo(Key, Org(r)) = FindEntity(Id==key &&
 *   OrganizeId==Org) -> SysMedicineAntibioticInfoEntity (xt_ypKss)
 *   hoặc null; Id/OrganizeId không trắng (Key=P trim bỏ trắng,
 *   Org throw khi trắng).
 * - MedicineSupplier_GetFormJson (:208): FindEntity(KeyInt) ->
 *   SysMedicineSupplierEntity (xt_ypgys) hoặc null; chỉ query PK
 *   nên OrganizeId giữ nullable bảo thủ.
 * - AntibioticType_GetById (:415): FindEntity(Id==Key &&
 *   OrganizeId==Org(r)) -> SysMedicineAntibioticTypeEntity
 *   (xt_kssType) hoặc null; Id/OrganizeId không trắng.
 * - SysMedicineAuthority_GetFormJson (Settlement :614): repo
 *   GetForm(Key) = FindEntity(qxId) -> SysMedicineAuthorityEntity
 *   (xt_qxkz) hoặc null; qxId không trắng, OrganizeId nullable.
 * - SysMedicineAuthorityRelation_GetFormJson (Settlement :665):
 *   GetForm(Key) = FindEntity(id) ->
 *   SysMedicineAuthorityRelationEntity (xt_qxkz_rel) hoặc null;
 *   id không trắng, OrganizeId nullable.
 * Kiểu entity/VO: PK int (ypId/gysId) hoặc string không trắng
 * (Id/qxId/id), ypsxId/mrbzq/ypcd int non-nullable (LEFT JOIN
 * null map 0), cfl/jl/bzs/mzcls/zycls/cls/lsj/pfj/zfbl decimal
 * non-nullable hữu hạn (cột DB nullable -> null map 0),
 * medid/medextid/px/syts/kcyjz int?, yl/dczdjl/dczdsl/ljzdjl/
 * ljzdsl/mrjl/cxjje/dcxl/mbxl + jlfw/pcfw/DDDnum/xj decimal?,
 * LastModifyTime/zjtzsj/LastYBUploadTime DateTime?, string còn
 * lại null/trắng thật (probe DB read-only: xt_yp 308 dòng
 * cxjje/px null 111/308 + zt '0' 4 dòng, xt_ypsx yl/dcxl/mbxl/
 * zjtzsj/kcyjz null 308/308 + mrjl null 288/308, xt_ypgys
 * Email null 3/3, xt_kssType parentId null 34/58 + zt '0' 45/58,
 * xt_ypKss jlfwBegin null 136/137 + xj null 137/137, xt_qxkz
 * rel_qxId/memo null 43/43, xt_qxkz_rel memo/LastModifyTime
 * null 5153/5153; mẫu dot-2235), CreateTime entity (trừ VO
 * thuốc) DateTime non-nullable chuỗi không trắng. Trước đây
 * BaseRowSchema record lỏng cho {}/{ypId:"1"}/{zt:1} qua BFF như
 * bản ghi thật, form sửa mở trên dữ liệu giả. Nay typed theo
 * action, fail-closed BAD_SCHEMA; data null envelope và lỗi
 * 40004 giữ nguyên; 'row' entity khác không đổi.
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

// SysMedicineVO đủ 94 property: string/DateTime? mặc định null
// (cột không select hoặc LEFT JOIN không khớp), số mặc định 0.
const MEDICINE_STR_FIELDS = [
  'ypCode', 'ypmc', 'TopOrganizeId', 'OrganizeId', 'ypqz', 'yphz',
  'spm', 'py', 'cfdw', 'jldw', 'bzdw', 'mzcldw', 'zxdw', 'zycldw',
  'cldw', 'djdw', 'zfxz', 'dlCode', 'jx', 'ycmc', 'ypbzdm',
  'yfbmCode', 'nbdl', 'mzzybz', 'CreatorCode', 'CreateTime',
  'LastModifyTime', 'LastModifierCode', 'zt', 'shbz', 'tsbz', 'jsbz',
  'gzy', 'mzy', 'yljsy', 'zbbz', 'zlff', 'sjap', 'yldw', 'ypgg',
  'ybdm', 'pzwh', 'yptssx', 'ypflCode', 'jzlx', 'zjtzsj', 'xglx',
  'ghdw', 'sfdlMc', 'jxmc', 'ypflMc', 'LastYBUploadTime', 'isSynch',
  'mrpc', 'isKss', 'kssId', 'jybz', 'ybbz', 'xnhybdm', 'bz',
  'gjybdm', 'gjybmc', 'tsypbz', 'mryf', 'mryfmc', 'ybgg', 'ypzsm',
];

const MEDICINE: Record<string, unknown> = {
  ...Object.fromEntries(MEDICINE_STR_FIELDS.map((f) => [f, null])),
  ypId: 11,
  ypCode: 'YP01',
  ypmc: 'Paracetamol 500mg',
  OrganizeId: 'org-1',
  spm: 'Paracetamol',
  py: 'P',
  cfl: 0,
  jl: 500,
  jldw: 'mg',
  bzs: 100,
  bzdw: 'viên',
  mzcls: 10,
  mzcldw: 'viên',
  zxdw: 'viên',
  zycls: 10,
  zycldw: 'viên',
  cls: 0,
  djdw: 'viên',
  lsj: 1000.5,
  pfj: 800,
  zfbl: 1,
  dlCode: 'DL01',
  jx: 'JX01',
  medid: null,
  medextid: null,
  mzzybz: '1',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  zt: '1',
  px: null,
  ypsxId: 0,
  yl: null,
  syts: null,
  dczdjl: null,
  dczdsl: null,
  ljzdjl: null,
  ljzdsl: null,
  mrbzq: 0,
  ypcd: 0,
  mrjl: null,
  cxjje: null,
  dcxl: null,
  mbxl: null,
  kcyjz: null,
};

const VALID: Array<[string, Record<string, unknown>]> = [
  ['SysMedicine_GetFormJson', MEDICINE],
  [
    'SysMedicine_GetKssById',
    {
      Id: 'kss-1',
      OrganizeId: 'org-1',
      kssLevel1TypeId: 'kt-1',
      kssLevel2TypeId: null,
      qxjb: '0',
      jlfwBegin: null,
      jlfwEnd: null,
      pcfwBegin: null,
      pcfwEnd: null,
      DDDnum: 3,
      DDDdw: 'g',
      xj: null,
      kp: '',
      ...AUDIT,
      kssjldw: 'mg',
    },
  ],
  [
    'MedicineSupplier_GetFormJson',
    {
      gysId: 2,
      gysCode: 'GYS01',
      gysmc: 'Nhà cung cấp 1',
      OrganizeId: 'org-1',
      Mcsx: null,
      Srm1: null,
      Srm2: null,
      Khyh: null,
      Yhzh: null,
      Dz: null,
      Yzbm: null,
      Lxr: null,
      Lxdh: null,
      Email: null,
      Bz: null,
      py: 'NCC',
      ...AUDIT,
      px: null,
    },
  ],
  [
    'AntibioticType_GetById',
    {
      Id: 'kt-1',
      OrganizeId: 'org-1',
      typeName: 'Nhóm kháng sinh 1',
      typelevel: '1',
      qxjb: '0',
      qxjbmc: 'Thuốc dùng không hạn chế',
      parentId: null,
      ...AUDIT,
      zt: '0',
    },
  ],
  [
    'SysMedicineAuthority_GetFormJson',
    {
      qxId: 'qx-1',
      qxCode: 'QX01',
      qxmc: 'Quyền 1',
      rel_lxcode: '1',
      rel_value: '1',
      rel_qxId: null,
      OrganizeId: 'org-1',
      ...AUDIT,
      memo: null,
      rel_lxywcode: null,
      rel_lxywdesc: null,
    },
  ],
  [
    'SysMedicineAuthorityRelation_GetFormJson',
    {
      id: 'rel-1',
      qxId: 'qx-1',
      gh: '000000',
      OrganizeId: 'org-1',
      ...AUDIT,
      memo: null,
    },
  ],
];

describe('dot-2369 typed row schema cho SysMedicine', () => {
  it('entity đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Dòng legacy thuốc: OrganizeId null (không lọc Org),
    // CreateTime VO DateTime? null, string trắng, zt '0',
    // decimal/int 0, join null — hợp lệ theo kiểu VO.
    const legacyMedicine = {
      ...MEDICINE,
      OrganizeId: null,
      py: '',
      CreatorCode: null,
      CreateTime: null,
      zt: '0',
      jl: 0,
      lsj: 0,
      zfbl: 0.5,
      px: 3,
      cxjje: 1000.25,
      mrjl: 1,
      kcyjz: 5,
      sfdlMc: 'Thuốc',
    };
    await expect(callRow('SysMedicine_GetFormJson', legacyMedicine)).resolves.toEqual(
      legacyMedicine,
    );
    // Supplier/Authority/Relation OrganizeId null (FindEntity
    // chỉ query PK), zt '0' giữ nguyên.
    await expect(
      callRow('MedicineSupplier_GetFormJson', { ...VALID[2][1], OrganizeId: null, zt: '0' }),
    ).resolves.toMatchObject({ gysId: 2, OrganizeId: null, zt: '0' });
    await expect(
      callRow('SysMedicineAuthority_GetFormJson', { ...VALID[4][1], OrganizeId: null, zt: '0' }),
    ).resolves.toMatchObject({ qxId: 'qx-1', OrganizeId: null, zt: '0' });
    // Field lạ passthrough như convention portal.
    await expect(
      callRow('SysMedicineAuthorityRelation_GetFormJson', { ...VALID[5][1], extraCol: 'x' }),
    ).resolves.toMatchObject({ id: 'rel-1', extraCol: 'x' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['SysMedicine_GetFormJson', {}],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypId: '11' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypId: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypId: 1.5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypmc: 5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, jl: '500' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, jl: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, lsj: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, zfbl: true }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, cxjje: '1' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, mrbzq: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypcd: 1.5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, px: '1' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, kcyjz: '5' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, CreateTime: 5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, zt: 1 }],
      ['SysMedicine_GetFormJson', { ypId: 11, ypCode: 'YP01' }],
      ['SysMedicine_GetKssById', {}],
      ['SysMedicine_GetKssById', { ...VALID[1][1], Id: null }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], Id: '  ' }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], Id: 5 }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], OrganizeId: null }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], OrganizeId: '  ' }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], DDDnum: '3' }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], xj: true }],
      ['SysMedicine_GetKssById', { ...VALID[1][1], CreateTime: null }],
      ['SysMedicine_GetKssById', { Id: 'kss-1', OrganizeId: 'org-1' }],
      ['MedicineSupplier_GetFormJson', {}],
      ['MedicineSupplier_GetFormJson', { ...VALID[2][1], gysId: '2' }],
      ['MedicineSupplier_GetFormJson', { ...VALID[2][1], gysmc: 5 }],
      ['MedicineSupplier_GetFormJson', { ...VALID[2][1], px: '1' }],
      ['MedicineSupplier_GetFormJson', { ...VALID[2][1], zt: 1 }],
      ['MedicineSupplier_GetFormJson', { gysId: 2, gysCode: 'GYS01' }],
      ['AntibioticType_GetById', {}],
      ['AntibioticType_GetById', { ...VALID[3][1], Id: null }],
      ['AntibioticType_GetById', { ...VALID[3][1], Id: '  ' }],
      ['AntibioticType_GetById', { ...VALID[3][1], OrganizeId: null }],
      ['AntibioticType_GetById', { ...VALID[3][1], typelevel: 1 }],
      ['AntibioticType_GetById', { ...VALID[3][1], parentId: 5 }],
      ['AntibioticType_GetById', { Id: 'kt-1', OrganizeId: 'org-1' }],
      ['SysMedicineAuthority_GetFormJson', {}],
      ['SysMedicineAuthority_GetFormJson', { ...VALID[4][1], qxId: null }],
      ['SysMedicineAuthority_GetFormJson', { ...VALID[4][1], qxId: '  ' }],
      ['SysMedicineAuthority_GetFormJson', { ...VALID[4][1], qxId: 5 }],
      ['SysMedicineAuthority_GetFormJson', { ...VALID[4][1], rel_value: 1 }],
      ['SysMedicineAuthority_GetFormJson', { qxId: 'qx-1', qxCode: 'QX01' }],
      ['SysMedicineAuthorityRelation_GetFormJson', {}],
      ['SysMedicineAuthorityRelation_GetFormJson', { ...VALID[5][1], id: null }],
      ['SysMedicineAuthorityRelation_GetFormJson', { ...VALID[5][1], id: '  ' }],
      ['SysMedicineAuthorityRelation_GetFormJson', { ...VALID[5][1], gh: 5 }],
      ['SysMedicineAuthorityRelation_GetFormJson', { ...VALID[5][1], zt: false }],
      ['SysMedicineAuthorityRelation_GetFormJson', { id: 'rel-1', qxId: 'qx-1' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
    // Thiếu bất kỳ property nào của entity/VO cũng fail-closed
    // (Newtonsoft không bỏ null nên property luôn có mặt).
    for (const [action, row] of VALID) {
      for (const field of Object.keys(row)) {
        const missing = { ...row };
        delete missing[field];
        await expect(callRow(action, missing), `${action} thiếu ${field}`).rejects.toThrowError(
          'Dữ liệu trả về không đúng định dạng',
        );
      }
    }
  });

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg, row entity khác không đổi', async () => {
    await expect(callRow('SysMedicine_GetFormJson', null)).resolves.toBeNull();
    await expect(callRow('SysMedicine_GetKssById', null)).resolves.toBeNull();
    await expect(callRow('AntibioticType_GetById', null)).resolves.toBeNull();
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('MedicineSupplier_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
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
