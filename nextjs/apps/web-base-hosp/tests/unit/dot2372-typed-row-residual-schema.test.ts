import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, type BaseCallContext } from '@/lib/base-api';

/**
 * dot-2372 (partial-fix324, verify364): đóng 5/52 action kind 'row'
 * entity còn record lỏng cuối cùng — BaseController.Sys.cs /
 * BaseController.Sys2.cs (HOSP.API):
 * - Application_GetFormJson (Sys :613): ISysApplicationRepo
 *   .FindEntity(Key(r)) -> SysApplicationEntity (Sys_Application,
 *   8 property, không px) hoặc null.
 * - ItemsData_GetFormJson (Sys2 :67): ISysItemsDetailRepository
 *   .FindEntity(Key(r)) -> SysItemsDetailEntity (Sys_ItemsDetail,
 *   14 property; OrganizeId '*' là mục dùng chung thật) hoặc null.
 * - ItemsType_GetFormJson (Sys2 :134): ISysItemsRepository
 *   .FindEntity(Key(r)) -> SysItemsEntity (Sys_Items, 11 property)
 *   hoặc null.
 * - Registor_GetRegistorForm (Sys2 :309): Safe(IAccessAuthRepo
 *   .FindEntity(Key(r))) -> AccessAuthEntity (xt_accessregistor,
 *   15 property) nhưng Safe (BaseController:582) cắt field tên
 *   chứa password/secretkey hoặc đúng accesskey nên payload thật
 *   còn 14 property, KHÔNG có accesskey; schema chặn luôn
 *   accesskey nếu backend thoái lui lộ khóa (fail-closed, không
 *   passthrough bí mật). Bảng xt_accessregistor vắng ở demo DB
 *   (vendor DDL) nên không probe được dòng thật — kiểu theo
 *   entity, nullable bảo thủ.
 * - CommonLibrary_GetFormJson (Sys2 :561): KeyInt(r) có giá trị
 *   thì ICommonLibraryDmnService.GetFormJson(ypId) — SQL
 *   xt_yp_base LEFT JOIN xt_ypsx_base/xt_sfdl_base/xt_ypjx/
 *   xt_ypfl/xt_ypyf WHERE x.ypId=@ypId -> cùng SysMedicineVO
 *   94 property như SysMedicine_GetFormJson (dot-2369, cột không
 *   select như kcyjz giữ default null, CreateTime VO DateTime?
 *   nullable) nên tái dùng SysMedicineFormSchema; không khóa/
 *   không thấy -> data null giữ nguyên.
 * FindEntity chỉ query PK Id=@pk, không lọc OrganizeId nên
 * OrganizeId/TopOrganizeId giữ nullable bảo thủ; Key(r)=P(r) trim
 * bỏ khóa trắng nên Id trả về không trắng. Kiểu entity: Id string
 * không trắng, px/AuthorizedLev/AuthorizedPeriod int?,
 * LastModifyTime DateTime?, CreateTime DateTime non-nullable
 * chuỗi không trắng, CreatorCode/LastModifierCode/zt + string
 * còn lại null/trắng thật (Sys_Application Host null 1/4 +
 * LastModifyTime null 3/4, Sys_ItemsDetail ParentId null 507/507
 * + px null 440/507 + zt '0' 47 + OrganizeId '*' 364/507,
 * Sys_Items ParentId null 65/73 + px null 73/73 + zt '0' 1,
 * xt_yp_base 0 dòng — probe DB read-only; mẫu dot-2235; Newtonsoft
 * CreateResponse không bỏ null nên mọi property luôn có mặt).
 * Trước đây BaseRowSchema record lỏng cho {}/{Id:5}/{zt:1}/
 * {accesskey:...} qua BFF như bản ghi thật. Nay typed theo
 * action, fail-closed BAD_SCHEMA; data null envelope và lỗi
 * 40004 giữ nguyên. Sau vòng này 52/52 action 'row' đã typed.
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
  process.env.SVC_NEXTJS_PASSWORD = 'svc-pass';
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

// SysMedicineVO đủ 94 property (mẫu dot-2369): string/DateTime?
// mặc định null (cột không select/LEFT JOIN không khớp), số 0.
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
  OrganizeId: '*',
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
  [
    'Application_GetFormJson',
    { Id: 'app-1', Name: 'Ứng dụng', Host: null, ...AUDIT },
  ],
  [
    'ItemsData_GetFormJson',
    {
      Id: 'item-detail-1',
      TopOrganizeId: '*',
      OrganizeId: '*',
      ItemId: 'item-1',
      ParentId: null,
      Name: 'Mục từ điển',
      Code: 'MUC01',
      Description: null,
      px: null,
      ...AUDIT,
    },
  ],
  [
    'ItemsType_GetFormJson',
    {
      Id: 'item-1',
      ParentId: null,
      Name: 'Loại từ điển',
      Code: 'LOAI01',
      Description: null,
      px: null,
      ...AUDIT,
    },
  ],
  [
    'Registor_GetRegistorForm',
    {
      Id: 'reg-1',
      OrganizeId: 'org-1',
      RegCode: 'REG01',
      RegName: 'Đăng ký truy cập',
      py: 'DK',
      AuthorizedLev: 1,
      AuthorizedPeriod: null,
      Memo: null,
      ...AUDIT,
      px: null,
    },
  ],
  ['CommonLibrary_GetFormJson', MEDICINE],
];

describe('dot-2372 typed row schema cho Application/ItemsData/ItemsType/Registor/CommonLibrary', () => {
  it('entity/VO đúng spec giữ nguyên, kể cả null thật và zt 0', async () => {
    for (const [action, row] of VALID) {
      await expect(callRow(action, row), action).resolves.toEqual(row);
    }
    // Application Host/Name trắng, CreatorCode null, zt '0'.
    await expect(
      callRow('Application_GetFormJson', {
        ...VALID[0][1],
        Name: '',
        Host: 'http://127.0.0.1:5208',
        CreatorCode: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ Host: 'http://127.0.0.1:5208', zt: '0' });
    // ItemsData OrganizeId tổ chức thật/null bảo thủ, px có giá trị.
    await expect(
      callRow('ItemsData_GetFormJson', {
        ...VALID[1][1],
        OrganizeId: null,
        TopOrganizeId: null,
        ParentId: 'item-detail-0',
        px: 3,
        zt: '0',
      }),
    ).resolves.toMatchObject({ OrganizeId: null, px: 3, zt: '0' });
    // ItemsType ParentId có giá trị, Description trắng.
    await expect(
      callRow('ItemsType_GetFormJson', {
        ...VALID[2][1],
        ParentId: 'item-0',
        Description: '',
        px: 1,
        zt: '0',
      }),
    ).resolves.toMatchObject({ ParentId: 'item-0', px: 1, zt: '0' });
    // Registor: OrganizeId null bảo thủ, AuthorizedLev/Period
    // null, field lạ (không phải bí mật) passthrough.
    await expect(
      callRow('Registor_GetRegistorForm', {
        ...VALID[3][1],
        OrganizeId: null,
        AuthorizedLev: null,
        AuthorizedPeriod: 365,
        Memo: '',
        px: 2,
        zt: '0',
        extraCol: 'x',
      }),
    ).resolves.toMatchObject({
      OrganizeId: null,
      AuthorizedLev: null,
      AuthorizedPeriod: 365,
      extraCol: 'x',
      zt: '0',
    });
    // CommonLibrary: CreateTime VO nullable, zt '0', px null.
    await expect(
      callRow('CommonLibrary_GetFormJson', {
        ...MEDICINE,
        CreateTime: null,
        zt: '0',
      }),
    ).resolves.toMatchObject({ ypId: 11, CreateTime: null, zt: '0' });
  });

  it('data lệch spec fail-closed BAD_SCHEMA, không qua như bản ghi thật', async () => {
    const bad: Array<[string, unknown]> = [
      ['Application_GetFormJson', {}],
      ['Application_GetFormJson', { ...VALID[0][1], Id: null }],
      ['Application_GetFormJson', { ...VALID[0][1], Id: '  ' }],
      ['Application_GetFormJson', { ...VALID[0][1], Id: 5 }],
      ['Application_GetFormJson', { ...VALID[0][1], Name: 5 }],
      ['Application_GetFormJson', { ...VALID[0][1], Host: 5 }],
      ['Application_GetFormJson', { ...VALID[0][1], CreateTime: null }],
      ['Application_GetFormJson', { ...VALID[0][1], CreateTime: '  ' }],
      ['Application_GetFormJson', { ...VALID[0][1], zt: 1 }],
      ['Application_GetFormJson', { Id: 'app-1', Name: 'Ứng dụng' }],
      ['ItemsData_GetFormJson', {}],
      ['ItemsData_GetFormJson', { ...VALID[1][1], Id: null }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], Id: '  ' }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], Id: 5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], OrganizeId: 5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], TopOrganizeId: 5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], ItemId: 5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], ParentId: 5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], px: '1' }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], px: 1.5 }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], CreateTime: null }],
      ['ItemsData_GetFormJson', { ...VALID[1][1], zt: 1 }],
      ['ItemsData_GetFormJson', { Id: 'item-detail-1', Name: 'Mục' }],
      ['ItemsType_GetFormJson', {}],
      ['ItemsType_GetFormJson', { ...VALID[2][1], Id: null }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], Id: '  ' }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], Id: 5 }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], ParentId: 5 }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], Name: 5 }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], px: '1' }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], px: 0.5 }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], CreateTime: null }],
      ['ItemsType_GetFormJson', { ...VALID[2][1], zt: false }],
      ['ItemsType_GetFormJson', { Id: 'item-1', Name: 'Loại' }],
      ['Registor_GetRegistorForm', {}],
      ['Registor_GetRegistorForm', { ...VALID[3][1], Id: null }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], Id: '  ' }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], Id: 5 }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], OrganizeId: 5 }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], RegCode: 5 }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], AuthorizedLev: '1' }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], AuthorizedLev: 1.5 }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], AuthorizedPeriod: '365' }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], px: '1' }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], CreateTime: null }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], zt: 1 }],
      // Safe phải cắt accesskey: backend lộ khóa -> fail-closed,
      // không passthrough bí mật qua BFF.
      ['Registor_GetRegistorForm', { ...VALID[3][1], accesskey: 'secret' }],
      ['Registor_GetRegistorForm', { ...VALID[3][1], accesskey: null }],
      ['Registor_GetRegistorForm', { Id: 'reg-1', RegCode: 'REG01' }],
      ['CommonLibrary_GetFormJson', {}],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, ypId: '11' }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, ypId: null }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, ypmc: 5 }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, lsj: '1000' }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, lsj: null }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, px: '1' }],
      ['CommonLibrary_GetFormJson', { ...MEDICINE, zt: 1 }],
      ['CommonLibrary_GetFormJson', { ypId: 11, ypmc: 'Paracetamol' }],
    ];
    for (const [action, data] of bad) {
      await expect(callRow(action, data), `${action} ${JSON.stringify(data)}`).rejects.toThrowError(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
    // Thiếu bất kỳ property nào của entity/VO cũng fail-closed
    // (Newtonsoft không bỏ null nên property luôn có mặt;
    // Registor thiếu accesskey là đúng spec Safe nên không tính).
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

  it('envelope data null giữ null, lỗi 40004 giữ sub_msg', async () => {
    for (const [action] of VALID) {
      await expect(callRow(action, null), action).resolves.toBeNull();
    }
    nextEnvelope = { code: 40004, sub_msg: 'Mã tổ chức không được để trống.', data: null };
    await expect(callBase('Application_GetFormJson', {}, CTX, 'row')).rejects.toThrowError(
      'Mã tổ chức không được để trống.',
    );
    nextEnvelope = null;
  });
});
