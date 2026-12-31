import { describe, expect, it } from 'vitest';
import {
  AuthAppRowSchema,
  BaseApiMenuRowsSchema,
  BaseApiOperatorModelSchema,
  BaseApiRegAppRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';
import {
  CashPaySchema,
  DepartSchema,
  DutyStaffSchema,
  FailedCodeMessageSchema,
  MajorClassSchema,
  NationSchema,
  NationalitySchema,
  PatiAreaSchema,
  PatientNatureSchema,
  StaffDutySchema,
  SysItemDetailSchema,
  SysItemSchema,
  WardDeptRelationSchema,
} from '@/lib/catalog';

/**
 * Vòng 66 S4 web-base-web — đóng khóa secret còn sót
 * apiKey/authorization/cookie non-null ở schema dòng còn lại.
 * Quy trình 6 bước: Planning (rà residual: vòng 64 chốt họ rows
 * baseapi.ts, vòng 65 chốt họ catalog, nhưng hai tập khóa
 * SECRET_KEYS/CATALOG_SECRET_KEYS chưa có apiKey/authorization/
 * cookie — ba khóa users.ts đã coi nhạy cảm từ vòng 52 — nên
 * biến thể hoa-thường/gạch dưới/gạch nối, kể cả lồng trong
 * trường lạ/mảng, vẫn lọt nguyên văn qua .passthrough() vào
 * object BFF) → Review (spec .NET đã đối chiếu vòng 21–32 và
 * 40/61–63: entity/VO các họ dòng này không có trường
 * apiKey/authorization/cookie; .NET bind không phân biệt
 * hoa-thường nên mọi biến thể là một trường) → Development
 * (thêm apikey/xapikey/authorization/cookie/setcookie vào hai
 * tập khóa dùng chung: chỉ null/thiếu mới là thật, non-null kể
 * cả chuỗi rỗng/0/false fail tường minh; [] rỗng thật, 0/null
 * thật và trường lạ không phải secret giữ nguyên) → Testing
 * (test này đỏ trước, xanh sau + test vòng 64/65 + tsc phạm vi)
 * → Review (không đăng nhập/build nặng, tiếng Việt có dấu) →
 * Publishing (commit nhánh riêng, không merge/push; parent
 * tích hợp).
 */

const audit = {
  createTime: '0001-01-01T00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

// Họ rows baseapi.ts (vòng 64) — fixture dòng thật tối thiểu.
const baseapiRows = [
  [
    'menu',
    BaseApiMenuRowsSchema,
    {
      id: 'm1',
      organizeId: null,
      parentId: null,
      name: 'Quản lý hệ thống',
      enName: null,
      code: 'SYS',
      appId: 'BASE.BASE',
      icon: null,
      urlAddress: '/sys',
      target: null,
      px: 0,
      description: null,
      zt: '1',
    },
  ],
  [
    'ứng dụng',
    BaseApiRegAppRowsSchema,
    {
      authId: 'a1',
      appId: 'BASE.BASE',
      appName: 'Quản trị cơ sở',
      domain: '',
      host: null,
      authType: 0,
    },
  ],
  [
    'cách dùng thuốc',
    DrugUsageRowsSchema,
    {
      yfId: '10',
      yfCode: '00001',
      yfmc: 'Sắc trước',
      py: null,
      px: 0,
      yplx: '2',
      createTime: '2019-04-18T20:40:16.623',
      creatorCode: 'root',
      lastModifyTime: null,
      lastModifierCode: null,
      zt: '1',
    },
  ],
  [
    'liên hệ dạng bào chế',
    DrugFormulationUsageRowsSchema,
    { jxCode: 'jx1', yfCode: 'yf1', zt: '1' },
  ],
  [
    'cơ sở',
    SysOrgVoRowsSchema,
    {
      topOrganizeId: 'top-1',
      organizeId: 'org-1',
      code: 'BV01',
      name: 'Bệnh viện mẫu',
      parentId: null,
      gjjgdm: null,
      zt: '1',
    },
  ],
  [
    'khoa',
    SysDepartmentRowsSchema,
    {
      id: 'd1',
      code: 'KS01',
      name: 'Khoa Nội',
      organizeId: 'org-1',
      topOrganizeId: 'top-1',
      zt: '1',
      mzzybz: 0,
      yjbz: false,
      creatorCode: '000000',
      createTime: '2026-01-01T00:00:00',
      parentId: null,
      py: null,
      ybksbm: null,
      zxks: null,
      zlks: null,
      lastModifyTime: null,
      lastModifierCode: null,
      iscz: null,
      ybksbm2: null,
      px: 0,
    },
  ],
  [
    'người dùng',
    SysUserVORowsSchema,
    {
      id: 'u1',
      topOrganizeId: 'top-1',
      account: '000000',
      languageType: null,
      userPassword: null,
      userSecretkey: null,
      locked: false,
      zt: '1',
      mustChangePassword: null,
      gh: '000000',
      name: 'Quản trị viên',
      departmentCode: 'KS01',
      departmentName: 'Khoa Nội',
      organizeId: 'org-1',
      organizeName: null,
    },
  ],
] as const;

// Họ dòng catalog.ts (vòng 65) — fixture dòng thật tối thiểu.
const catalogRows = [
  [
    'Depart',
    DepartSchema,
    {
      id: '05c13562-c99c-4a6c-b2eb-0d0c64ef422d',
      organizeId: 'org-1',
      topOrganizeId: 'org-top',
      parentId: null,
      name: 'Khoa Phụ sản',
      code: 'KS04',
      py: 'FK',
      mzzybz: 0,
      yjbz: true,
      creatorCode: '000000',
      createTime: '2024-03-28T15:11:22.477',
      lastModifyTime: null,
      lastModifierCode: null,
      px: null,
      zt: '1',
      zxks: '1',
      ybksbm: null,
      iscz: null,
      ybksbm2: null,
      zlks: '1',
    },
  ],
  [
    'Nation',
    NationSchema,
    { mzId: 0, mzCode: '01', mzmc: 'Kinh', py: null, zt: null, ...audit },
  ],
  [
    'Nationality',
    NationalitySchema,
    { gjId: 0, gjCode: 'VN', gjmc: 'Việt Nam', py: null, zt: null, ...audit },
  ],
  [
    'PatientNature',
    PatientNatureSchema,
    {
      brxzbh: 0,
      organizeId: 'org-1',
      brxz: '1',
      brxzmc: 'Tự chi trả',
      py: null,
      brxzlb: null,
      ybjylx: null,
      ybtsdy: null,
      jyfyfw: null,
      pzbz: null,
      mzzybz: null,
      bzs: 0,
      sqjmbz: null,
      zhxz: null,
      zt: '1',
      syybbf: null,
      brxxpz: null,
      fpdymb: null,
      fpdyghmb: null,
      px: 0,
      bz: null,
      parentId: null,
      insutype: null,
      ...audit,
    },
  ],
  [
    'StaffDuty',
    StaffDutySchema,
    {
      staffId: 's1',
      staffName: 'Nguyễn Văn A',
      staffPY: null,
      staffGh: '0001',
      organizeId: 'org-1',
      dutyCode: 'gatjys',
      dutyName: 'Bác sĩ',
      zt: '1',
      kflb: null,
    },
  ],
  [
    'DutyStaff',
    DutyStaffSchema,
    {
      staffName: 'Nguyễn Văn A',
      staffPY: null,
      staffGh: '0001',
      ks: 'KS01',
      ksmc: 'Khoa Nội',
      kspy: null,
      dutyCode: null,
    },
  ],
  [
    'PatiArea',
    PatiAreaSchema,
    {
      bqId: 0,
      bqCode: 'BQ01',
      bqmc: 'Khu 1',
      organizeId: 'org-1',
      py: null,
      zt: '1',
    },
  ],
  [
    'WardDeptRelation',
    WardDeptRelationSchema,
    { ks: 'KS01', ksmc: 'Khoa Nội', kspy: null, bq: 'BQ01', bqmc: 'Khu 1', bqpy: null },
  ],
  [
    'MajorClass',
    MajorClassSchema,
    {
      dlId: 0,
      dlCode: 'DL01',
      dlmc: 'Khám bệnh',
      organizeId: 'org-1',
      py: null,
      mzprintreportcode: null,
      mzprintbillcode: null,
      parentId: null,
      reportdlcode: null,
      dllb: 0,
      zt: '1',
    },
  ],
  [
    'CashPay',
    CashPaySchema,
    { xjzffsbh: 0, xjzffs: 'TM', xjzffsmc: 'Tiền mặt', zhxz: null, zt: '1', ...audit, px: 0 },
  ],
  ['SysItemDetail', SysItemDetailSchema, { name: 'Mục một', code: '1', zt: '1' }],
  [
    'SysItem',
    SysItemSchema,
    { type: 'OrganizeType', items: [{ name: 'Mục một', code: '1', zt: '1' }] },
  ],
  [
    'FailedCodeMessage',
    FailedCodeMessageSchema,
    {
      id: 'f1',
      organizeId: 'org-1',
      topOrganizeId: 'org-top',
      code: 'E001',
      msg: 'Lỗi mẫu',
      px: 0,
      createTime: null,
    },
  ],
] as const;

const operator = {
  userId: 'u1',
  userCode: '000000',
  roleIdList: [] as string[],
  isRoot: false,
  mustChangePassword: false,
};

// Biến thể hoa-thường/gạch dưới/gạch nối của ba khóa còn sót.
const secretKeys = [
  'apiKey',
  'ApiKey',
  'API_KEY',
  'api-key',
  'x-api-key',
  'X-Api-Key',
  'authorization',
  'Authorization',
  'AUTHORIZATION',
  'cookie',
  'Cookie',
  'COOKIE',
  'set-cookie',
  'Set-Cookie',
];

describe('vòng 66 S4 apiKey/authorization/cookie non-null typed fail-closed', () => {
  it('dòng thật + [] rỗng + 0/null thật + trường lạ giữ nguyên', () => {
    for (const [name, schema, row] of baseapiRows) {
      expect(schema.parse([]), name).toEqual([]);
      expect(schema.parse([{ ...row, truongLa: 'giữ' }]), name).toEqual([
        { ...row, truongLa: 'giữ' },
      ]);
      // Ba khóa null thật giữ nguyên, không giả rỗng.
      expect(
        schema.parse([
          { ...row, apiKey: null, authorization: null, cookie: null },
        ]),
        name,
      ).toEqual([{ ...row, apiKey: null, authorization: null, cookie: null }]);
    }
    for (const [name, schema, row] of catalogRows) {
      expect(schema.parse({ ...row, truongLa: 'giữ' }), name).toEqual({
        ...row,
        truongLa: 'giữ',
      });
      expect(
        schema.parse({ ...row, apiKey: null, authorization: null, cookie: null }),
        name,
      ).toEqual({ ...row, apiKey: null, authorization: null, cookie: null });
    }
    expect(BaseApiOperatorModelSchema.parse(operator)).toEqual(operator);
    expect(BaseApiOperatorModelSchema.parse(null)).toBeNull();
  });

  it('apiKey/authorization/cookie non-null mọi biến thể fail ở mọi họ dòng', () => {
    for (const [name, schema, row] of baseapiRows) {
      for (const key of secretKeys) {
        const result = schema.safeParse([{ ...row, [key]: 'bi-lo' }]);
        expect(result.success, `${name} ${key}`).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some((issue) =>
              issue.message.includes('bí mật'),
            ),
            `${name} ${key} thông điệp`,
          ).toBe(true);
        }
      }
    }
    for (const [name, schema, row] of catalogRows) {
      for (const key of secretKeys) {
        expect(
          schema.safeParse({ ...row, [key]: 'bi-lo' }).success,
          `${name} ${key}`,
        ).toBe(false);
      }
    }
    // Đường catalog từng dòng + operator cũng chốt.
    const regApp = baseapiRows[1][2];
    expect(
      AuthAppRowSchema.safeParse({ ...regApp, apiKey: 'bi-lo' }).success,
    ).toBe(false);
    for (const key of secretKeys) {
      expect(
        BaseApiOperatorModelSchema.safeParse({ ...operator, [key]: 'bi-lo' })
          .success,
        `operator ${key}`,
      ).toBe(false);
    }
  });

  it('chuỗi rỗng/0/false vẫn là non-null lệch spec, không giả rỗng', () => {
    for (const [name, schema, row] of baseapiRows) {
      for (const value of ['', 0, false]) {
        expect(
          schema.safeParse([{ ...row, authorization: value }]).success,
          `${name} ${String(value)}`,
        ).toBe(false);
      }
    }
    for (const [name, schema, row] of catalogRows) {
      for (const value of ['', 0, false]) {
        expect(
          schema.safeParse({ ...row, cookie: value }).success,
          `${name} ${String(value)}`,
        ).toBe(false);
      }
    }
  });

  it('khóa lồng trong trường lạ/mảng cũng fail, null lồng giữ nguyên', () => {
    for (const [name, schema, row] of baseapiRows) {
      expect(
        schema.safeParse([
          { ...row, truongLa: { nested: [{ 'x-api-key': 'bi-lo' }] } },
        ]).success,
        name,
      ).toBe(false);
      expect(
        schema.parse([{ ...row, truongLa: { nested: [{ cookie: null }] } }]),
        name,
      ).toEqual([{ ...row, truongLa: { nested: [{ cookie: null }] } }]);
    }
    for (const [name, schema, row] of catalogRows) {
      expect(
        schema.safeParse({
          ...row,
          truongLa: { nested: [{ Authorization: 'bi-lo' }] },
        }).success,
        name,
      ).toBe(false);
      expect(
        schema.parse({ ...row, truongLa: { nested: [{ apiKey: null }] } }),
        name,
      ).toEqual({ ...row, truongLa: { nested: [{ apiKey: null }] } });
    }
  });
});
