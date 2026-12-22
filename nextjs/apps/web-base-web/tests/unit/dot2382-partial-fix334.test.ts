import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_ROW_ACTIONS,
  baseRowSchemaForAction,
  parseBaseEnvelope,
} from '@/lib/base-api';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2382 (partial-fix334, verify379): đóng 4/25 action kind 'row'
 * còn record lỏng cuối cùng của web-base-web (21/25 đã typed
 * dot-2375..2381) — Ward/User/SysMedicine_GetFormJson/
 * SysMedicine_GetKssById, port schema web-base-hosp
 * dot-2366/2369/2371 sau đối chiếu spec trực tiếp:
 * - Ward: BaseController.Settlement.cs:751 FindEntity(KeyInt(r))
 *   (RepositoryBase:61 chỉ query PK bqId=@pk, không lọc
 *   OrganizeId -> OrganizeId nullable bảo thủ, không khóa/không
 *   thấy -> data null). SysWardEntity (xt_bq) 14 property, px int?.
 * - User: BaseController.UserStaff.cs:48 Safe(GetSysUserByUserId
 *   (Key(r))) — SQL select a.* from Sys_User where a.Id=@userId
 *   -> SysUserVO (SysUserEntity 10 + VO 8, Locked bool?, field VO
 *   gh/Name/DepartmentCode/DepartmentName/OrganizeId/
 *   OrganizeName/Description không có cột Sys_User nên null thật
 *   nhưng chỉ chặn sai kiểu), Safe cắt password/secretkey/
 *   accesskey (VO không có field như vậy), Id không trắng
 *   (Key=P trim bỏ trắng), không thấy -> data null.
 * - SysMedicine_GetFormJson: BaseController.Pharmacy.cs:62 KeyInt
 *   -> SysMedicineDmnService.GetFormJson SQL xt_yp LEFT JOIN
 *   xt_ypsx/xt_sfdl/xt_ypjx/xt_ypfl/xt_ypyf WHERE ypId=@ypId
 *   (không lọc OrganizeId) -> SysMedicineVO 94 property, cột
 *   không select giữ default null/0, CreateTime VO là DateTime?
 *   nên nullable (khác auditShape entity); không khóa/không thấy
 *   -> data null.
 * - SysMedicine_GetKssById: BaseController.Pharmacy.cs:129
 *   GetKssInfo(Key(r,"Id","id","keyValue"), Org(r)) =
 *   FindEntity(Id==Key && OrganizeId==Org) ->
 *   SysMedicineAntibioticInfoEntity (xt_ypKss) 19 property,
 *   KHÔNG có px (dùng auditShapeNoPx, không phải auditShape web
 *   đã gồm px), Id/OrganizeId không trắng (Org throw khi trắng).
 * Kiểu còn lại: PK int (bqId/ypId), ypsxId/mrbzq/ypcd int
 * non-nullable (LEFT JOIN null map 0), cfl/jl/bzs/mzcls/zycls/
 * cls/lsj/pfj/zfbl decimal non-nullable hữu hạn (cột DB nullable
 * -> null map 0), medid/medextid/px/syts/kcyjz int?, yl/dczdjl/
 * dczdsl/ljzdjl/ljzdsl/mrjl/cxjje/dcxl/mbxl + Kss jlfwBegin/
 * jlfwEnd/pcfwBegin/pcfwEnd/DDDnum/xj decimal?, LastModifyTime/
 * zjtzsj/LastYBUploadTime DateTime?, string còn lại null/trắng
 * thật (nullability cột chưa chứng minh, mẫu dot-2235; zt '0'
 * thật), CreatorCode/LastModifierCode/zt string, CreateTime
 * entity DateTime non-nullable chuỗi không trắng (Newtonsoft
 * không bỏ null nên mọi property luôn có mặt), passthrough
 * field lạ. Trước sửa record lỏng cho {}/{bqId:"1"}/{zt:1} qua
 * như bản ghi thật; nay typed fail-closed theo action, 25/25
 * 'row' đã typed nên action ngoài bảng cũng fail-closed
 * (z.never, mẫu hosp dot-2373) thay vì lùi record lỏng.
 */

const AUDIT = {
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: null,
};

const WARD = {
  bqId: 1,
  bqCode: 'BQ01',
  bqmc: 'Khu Nội',
  OrganizeId: 'org-1',
  py: 'KN',
  ...AUDIT,
  zt: '0',
  kzr_gh: null,
  hsz_gh: null,
  kfzlsz_gh: null,
};

const USER = {
  Id: 'user-1',
  TopOrganizeId: 'org-top',
  Account: '000000',
  LanguageType: null,
  ...AUDIT,
  gh: null,
  Name: null,
  DepartmentCode: null,
  DepartmentName: null,
  OrganizeId: null,
  OrganizeName: null,
  Description: null,
  Locked: null,
};

// SysMedicineVO 94 property theo đúng thứ tự/kiểu Domain VO.
const MEDICINE_STRINGS = [
  'ypCode', 'ypmc', 'TopOrganizeId', 'OrganizeId', 'ypqz', 'yphz',
  'spm', 'py', 'cfdw', 'jldw', 'bzdw', 'mzcldw', 'zxdw', 'zycldw',
  'cldw', 'djdw', 'zfxz', 'dlCode', 'jx', 'ycmc', 'ypbzdm',
  'yfbmCode', 'nbdl', 'mzzybz', 'CreatorCode', 'CreateTime',
  'LastModifyTime', 'LastModifierCode', 'zt', 'shbz', 'tsbz',
  'jsbz', 'gzy', 'mzy', 'yljsy', 'zbbz', 'zlff', 'sjap', 'yldw',
  'ypgg', 'ybdm', 'pzwh', 'yptssx', 'ypflCode', 'jzlx', 'zjtzsj',
  'xglx', 'ghdw', 'sfdlMc', 'jxmc', 'ypflMc', 'LastYBUploadTime',
  'isSynch', 'mrpc', 'isKss', 'kssId', 'jybz', 'ybbz', 'xnhybdm',
  'bz', 'gjybdm', 'gjybmc', 'tsypbz', 'mryf', 'mryfmc', 'ybgg',
  'ypzsm',
];
const MEDICINE_DECIMALS = [
  'cfl', 'jl', 'bzs', 'mzcls', 'zycls', 'cls', 'lsj', 'pfj', 'zfbl',
];
const MEDICINE_NULLABLE_DECIMALS = [
  'yl', 'dczdjl', 'dczdsl', 'ljzdjl', 'ljzdsl', 'mrjl', 'cxjje',
  'dcxl', 'mbxl',
];
const MEDICINE_NULLABLE_INTS = ['medid', 'medextid', 'px', 'syts', 'kcyjz'];

const MEDICINE: Record<string, unknown> = {
  ypId: 1,
  ypsxId: 0,
  mrbzq: 0,
  ypcd: 0,
  ...Object.fromEntries(MEDICINE_STRINGS.map((f) => [f, null])),
  ...Object.fromEntries(MEDICINE_DECIMALS.map((f) => [f, 0])),
  ...Object.fromEntries(MEDICINE_NULLABLE_DECIMALS.map((f) => [f, null])),
  ...Object.fromEntries(MEDICINE_NULLABLE_INTS.map((f) => [f, null])),
  ypCode: 'YP01',
  ypmc: 'Thuốc mẫu',
  OrganizeId: 'org-1',
  zt: '0',
  lsj: 1500.5,
  CreateTime: null,
};

const KSS = {
  Id: 'kss-1',
  OrganizeId: 'org-1',
  kssLevel1TypeId: 'type-1',
  kssLevel2TypeId: null,
  qxjb: '0',
  jlfwBegin: null,
  jlfwEnd: null,
  pcfwBegin: null,
  pcfwEnd: null,
  DDDnum: null,
  DDDdw: null,
  xj: null,
  kp: '0',
  CreatorCode: '000000',
  CreateTime: '2026-12-01 08:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  kssjldw: null,
};

const VALID: Array<[string, Record<string, unknown>]> = [
  ['Ward_GetFormJson', WARD],
  ['User_GetFormJson', USER],
  ['SysMedicine_GetFormJson', MEDICINE],
  ['SysMedicine_GetKssById', KSS],
];

describe('dot-2382 base-web typed row Ward/User/SysMedicine/Kss', () => {
  it('cả 4 action khai row, entity/VO đúng spec giữ nguyên kể cả null/zt 0 thật', () => {
    expect(Object.keys(MEDICINE)).toHaveLength(94);
    expect(Object.keys(KSS)).toHaveLength(19);
    for (const [action, row] of VALID) {
      expect(BASE_READ_ACTIONS[action], action).toBe('row');
      expect(baseRowSchemaForAction(action).parse(row), action).toEqual(row);
    }
    // Legacy/passthrough: OrganizeId Ward/User/Thuốc null (FindEntity/
    // SQL không lọc org), Locked true/false, CreateTime thuốc có giá
    // trị, decimal/int nullable có giá trị, field lạ passthrough.
    const wardLegacy = { ...WARD, OrganizeId: null, px: 2, extraCol: 'x' };
    expect(baseRowSchemaForAction('Ward_GetFormJson').parse(wardLegacy)).toEqual(
      wardLegacy,
    );
    const userLocked = { ...USER, Locked: true, LanguageType: 'en', px: 1 };
    expect(baseRowSchemaForAction('User_GetFormJson').parse(userLocked)).toEqual(
      userLocked,
    );
    const medicineFull = {
      ...MEDICINE,
      OrganizeId: null,
      CreateTime: '2026-12-01 08:00:00',
      cxjje: 2000,
      kcyjz: 10,
      medid: 3,
      extraCol: 'x',
    };
    expect(
      baseRowSchemaForAction('SysMedicine_GetFormJson').parse(medicineFull),
    ).toEqual(medicineFull);
    const kssFull = { ...KSS, jlfwBegin: 0.5, DDDnum: 1, xj: 500, zt: '0' };
    expect(baseRowSchemaForAction('SysMedicine_GetKssById').parse(kssFull)).toEqual(
      kssFull,
    );
  });

  it('data lệch spec fail-closed, không qua như bản ghi thật', () => {
    const bad: Array<[string, unknown]> = [
      ['Ward_GetFormJson', {}],
      ['Ward_GetFormJson', { ...WARD, bqId: '1' }],
      ['Ward_GetFormJson', { ...WARD, bqId: 1.5 }],
      ['Ward_GetFormJson', { ...WARD, bqId: null }],
      ['Ward_GetFormJson', { ...WARD, bqCode: 1 }],
      ['Ward_GetFormJson', { ...WARD, OrganizeId: 5 }],
      ['Ward_GetFormJson', { ...WARD, kzr_gh: 1 }],
      ['Ward_GetFormJson', { ...WARD, px: '1' }],
      ['Ward_GetFormJson', { ...WARD, zt: 0 }],
      ['Ward_GetFormJson', { ...WARD, CreateTime: null }],
      ['Ward_GetFormJson', { ...WARD, CreateTime: '  ' }],
      ['Ward_GetFormJson', { bqId: 1, bqmc: 'x' }],
      ['User_GetFormJson', {}],
      ['User_GetFormJson', { ...USER, Id: 5 }],
      ['User_GetFormJson', { ...USER, Id: '' }],
      ['User_GetFormJson', { ...USER, Id: '  ' }],
      ['User_GetFormJson', { ...USER, Id: null }],
      ['User_GetFormJson', { ...USER, Account: 1 }],
      ['User_GetFormJson', { ...USER, TopOrganizeId: 5 }],
      ['User_GetFormJson', { ...USER, gh: 1 }],
      ['User_GetFormJson', { ...USER, Locked: 'true' }],
      ['User_GetFormJson', { ...USER, Locked: 1 }],
      ['User_GetFormJson', { ...USER, px: 1.5 }],
      ['User_GetFormJson', { ...USER, zt: true }],
      ['User_GetFormJson', { ...USER, CreateTime: null }],
      ['User_GetFormJson', { Id: 'user-1', Account: 'x' }],
      ['SysMedicine_GetFormJson', {}],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypId: '1' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypId: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypmc: 1 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, OrganizeId: 5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, lsj: '1500' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, lsj: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, lsj: Number.POSITIVE_INFINITY }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, zfbl: Number.NaN }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypsxId: null }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, mrbzq: '0' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, ypcd: 1.5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, medid: '3' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, cxjje: '2000' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, kcyjz: 1.5 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, px: '1' }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, zt: 1 }],
      ['SysMedicine_GetFormJson', { ...MEDICINE, CreateTime: 5 }],
      ['SysMedicine_GetFormJson', { ypId: 1, ypmc: 'x' }],
      ['SysMedicine_GetKssById', {}],
      ['SysMedicine_GetKssById', { ...KSS, Id: 5 }],
      ['SysMedicine_GetKssById', { ...KSS, Id: ' ' }],
      ['SysMedicine_GetKssById', { ...KSS, Id: null }],
      ['SysMedicine_GetKssById', { ...KSS, OrganizeId: null }],
      ['SysMedicine_GetKssById', { ...KSS, OrganizeId: '  ' }],
      ['SysMedicine_GetKssById', { ...KSS, OrganizeId: 5 }],
      ['SysMedicine_GetKssById', { ...KSS, kssLevel1TypeId: 1 }],
      ['SysMedicine_GetKssById', { ...KSS, qxjb: 0 }],
      ['SysMedicine_GetKssById', { ...KSS, jlfwBegin: '0.5' }],
      ['SysMedicine_GetKssById', { ...KSS, DDDnum: Number.POSITIVE_INFINITY }],
      ['SysMedicine_GetKssById', { ...KSS, xj: '500' }],
      ['SysMedicine_GetKssById', { ...KSS, kp: 0 }],
      ['SysMedicine_GetKssById', { ...KSS, zt: 1 }],
      ['SysMedicine_GetKssById', { ...KSS, CreateTime: null }],
      ['SysMedicine_GetKssById', { Id: 'kss-1', OrganizeId: 'org-1' }],
    ];
    for (const [action, data] of bad) {
      expect(
        baseRowSchemaForAction(action).safeParse(data).success,
        `${action} ${JSON.stringify(data)}`,
      ).toBe(false);
    }
  });

  it('envelope BAD_SCHEMA/null/40004 giữ nguyên; 25/25 row typed, ngoài bảng fail-closed', () => {
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { bqId: '1' } },
        baseRowSchemaForAction('Ward_GetFormJson'),
      ),
    ).toThrowError(expect.objectContaining({ code: 'BAD_SCHEMA' }));
    expect(
      parseBaseEnvelope(
        { code: 10000, data: null },
        baseRowSchemaForAction('SysMedicine_GetFormJson'),
      ),
    ).toBeNull();
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL', sub_msg: 'Không tìm thấy dữ liệu', data: null },
        baseRowSchemaForAction('User_GetFormJson'),
      ),
    ).toThrowError(
      expect.objectContaining({ code: 40004, message: 'Không tìm thấy dữ liệu' }),
    );
    // Khóa residual: typed đúng bằng action 'row' của cả hai
    // allowlist (25, không trùng); action mới chưa khai schema
    // theo spec .NET bị chặn thay vì qua record lỏng.
    const rowActions = [
      ...Object.entries(BASE_READ_ACTIONS),
      ...Object.entries(BASE_WRITE_ACTIONS),
    ]
      .filter(([, kind]) => kind === 'row')
      .map(([action]) => action);
    expect(rowActions).toHaveLength(25);
    expect([...BASE_TYPED_ROW_ACTIONS].sort()).toEqual([...rowActions].sort());
    expect(
      baseRowSchemaForAction('Unknown_GetFormJson').safeParse({ Id: 'x' }).success,
    ).toBe(false);
    expect(
      baseRowSchemaForAction('__proto__').safeParse({ Id: 'x' }).success,
    ).toBe(false);
  });
});
