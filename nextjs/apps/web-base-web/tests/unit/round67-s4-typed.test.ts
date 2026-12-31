import { describe, expect, it } from 'vitest';
import {
  AuthOrgNodesSchema,
  BaseAckSchema,
  BasePagedSchema,
  BaseRowsSchema,
  DutyListNodesSchema,
  ItemDetailsByCodeSchema,
  StaffExportSchema,
  SysMedicineUsageFloatRowsSchema,
  SysMedicineUsageGridRowsSchema,
  SysNationFormSchema,
  SysNationGridRowsSchema,
  SysTCMSyndromeGridRowsSchema,
  TreeSelectNodesSchema,
  UserFormSchema,
  VisitNumSchema,
  baseAnySchemaForAction,
  baseRowSchemaForAction,
} from '@/lib/base-api';
import {
  ChargeCategorySchema,
  ChargeItemPageSchema,
  ChargeItemSchema,
  HisDiagnoseSchema,
  MedicinePageSchema,
  MedicineSchema,
  SysOrgRowsSchema,
  typedRows,
} from '@/lib/manage-api';

/**
 * Vòng 67 S4 web-base-web — đóng residual vòng 66: hai client
 * còn lại base-api.ts (HOSP.API 5333) và manage-api.ts
 * (WebAPI.Manage 8016) chưa có chốt khóa bí mật nào, nên mọi
 * schema .passthrough() của chúng (dòng lỏng dùng chung, cây
 * chọn, selector, lưới, form, ack, any; nhóm thu phí/thuốc/
 * chẩn đoán/cơ sở phía Manage) vẫn cho khóa
 * secret/token/password/apiKey/authorization/cookie non-null
 * — mọi biến thể hoa-thường/gạch dưới/gạch nối, kể cả lồng
 * trong trường lạ/mảng — lọt nguyên văn vào object BFF.
 * Quy trình 6 bước: Planning (rà residual sau vòng 64–66 đã
 * chốt baseapi.ts/catalog.ts; hai file này là họ passthrough
 * còn lại) → Review (spec .NET đã đối chiếu ở các vòng typed
 * trước: entity/VO/Node/ack của các họ này không có trường
 * bí mật, riêng User form backend Safe cắt
 * password/secretkey/accesskey nên chỉ null/thiếu mới thật;
 * token dịch vụ/app-token là trường hợp lệ duy nhất, giữ
 * nguyên đường xin token, chỉ khóa bí mật khác kèm theo mới
 * fail) → Development (gắn quét khóa bí mật fail-closed ngay
 * sau mọi .passthrough() của hai file + dòng lỏng
 * BaseRows/BasePaged: non-null kể cả chuỗi rỗng/0/false fail
 * tường minh, [] rỗng thật, 0/null thật và trường lạ không
 * phải bí mật giữ nguyên) → Testing (test này đỏ trước, xanh
 * sau + test vòng 64–66 + tsc phạm vi) → Review (không đăng
 * nhập/build nặng, tiếng Việt có dấu) → Publishing (commit
 * nhánh riêng, không merge/push; parent tích hợp).
 */

const secretKeys = [
  'secret',
  'token',
  'access_token',
  'refreshToken',
  'password',
  'userPassword',
  'secretKey',
  'appSecret',
  'client_secret',
  'privateKey',
  'accessKey',
  'apiKey',
  'API_KEY',
  'x-api-key',
  'Authorization',
  'cookie',
  'Set-Cookie',
];

const audit = {
  CreatorCode: null,
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const treeNode = {
  id: 'n1',
  text: 'Nút mẫu',
  value: 'n1',
  parentId: null,
  isexpand: true,
  complete: true,
  showcheck: true,
  checkstate: 0,
  hasChildren: false,
  img: null,
  Ex1: null,
  Code: null,
  Ex3: null,
};

const usageRow = {
  yfId: 10,
  yfCode: '00001',
  yfmc: 'Sắc trước',
  py: null,
  yplx: '2',
  ...audit,
};

// Họ schema base-api.ts nhận một dòng/object — fixture tối thiểu thật.
const baseApiCases = [
  ['dòng lỏng dùng chung', BaseRowsSchema, [{ id: '1', px: 0, name: null }], 'row'],
  [
    'cơ sở ủy quyền',
    AuthOrgNodesSchema,
    [
      {
        id: 'org-1',
        text: 'Bệnh viện mẫu',
        value: null,
        parentId: null,
        isexpand: true,
        complete: true,
        showcheck: true,
        checkstate: 0,
        hasChildren: false,
        img: null,
        Ex1: null,
        Code: null,
        Ex3: null,
      },
    ],
    'row',
  ],
  ['cây chọn', TreeSelectNodesSchema, [treeNode], 'row'],
  ['selector chức vụ', DutyListNodesSchema, [treeNode], 'row'],
  [
    'form dân tộc',
    SysNationFormSchema,
    { mzId: 1, mzCode: '01', mzmc: 'Kinh', py: null, ...audit },
    'object',
  ],
  ['lưới cách dùng thuốc', SysMedicineUsageGridRowsSchema, [usageRow], 'row'],
  ['selector cách dùng thuốc', SysMedicineUsageFloatRowsSchema, [usageRow], 'row'],
  [
    'lưới dân tộc',
    SysNationGridRowsSchema,
    [{ mzId: 1, mzCode: '01', mzmc: 'Kinh', py: null, ...audit }],
    'row',
  ],
  [
    'lưới chứng hậu',
    SysTCMSyndromeGridRowsSchema,
    [
      {
        zhId: 1,
        OrganizeId: 'org-1',
        zhCode: 'ZH01',
        zhmc: 'Chứng mẫu',
        py: null,
        wb: null,
        ...audit,
      },
    ],
    'row',
  ],
  [
    'form người dùng',
    UserFormSchema,
    {
      Id: 'u1',
      TopOrganizeId: 'top-1',
      Account: '000000',
      LanguageType: null,
      ...audit,
      gh: '000000',
      Name: 'Quản trị viên',
      DepartmentCode: 'KS01',
      DepartmentName: 'Khoa Nội',
      OrganizeId: 'org-1',
      OrganizeName: null,
      Description: null,
      Locked: false,
    },
    'object',
  ],
  ['ack ghi', BaseAckSchema, { message: '', id: 0 }, 'object'],
  ['chi tiết mục theo mã', ItemDetailsByCodeSchema, { result: null }, 'object'],
  [
    'xuất nhân viên',
    StaffExportSchema,
    { fileName: 'a.xlsx', contentType: 'application/octet-stream', contentBase64: 'AA==' },
    'object',
  ],
  [
    'số lượng khám',
    VisitNumSchema,
    { OutpatientList: [{ num: 0 }], InpatientList: [] },
    'visit',
  ],
] as const;

function withSecret(value: unknown, kind: string, key: string, secret: unknown) {
  if (kind === 'row') {
    const rows = value as Array<Record<string, unknown>>;
    return [{ ...rows[0], [key]: secret }];
  }
  if (kind === 'visit') {
    const visit = value as { OutpatientList: Array<Record<string, unknown>> };
    return { ...visit, OutpatientList: [{ ...visit.OutpatientList[0], [key]: secret }] };
  }
  return { ...(value as Record<string, unknown>), [key]: secret };
}

// Họ schema manage-api.ts — fixture tối thiểu thật.
const manageCases = [
  ['nhóm thu phí', ChargeCategorySchema, { dlId: 1, dlCode: '01', dlmc: 'Khám bệnh', px: 0 }],
  ['thuốc', MedicineSchema, { ypId: 1, ypCode: 'YP01', ypmc: 'Thuốc mẫu', lsj: 0 }],
  ['hạng mục thu phí', ChargeItemSchema, { sfxmId: 1, sfxmCode: 'DV01', dj: 0 }],
  ['chẩn đoán', HisDiagnoseSchema, { ZDDM: 'A00', ZDMC: 'Bệnh mẫu', ZDDM_ICD10: null }],
] as const;

describe('vòng 67 S4 — khóa bí mật passthrough base-api/manage-api fail-closed', () => {
  it('dữ liệu thật []/0/null và khóa bí mật null giữ nguyên', () => {
    expect(BaseRowsSchema.parse([])).toEqual([]);
    expect(BasePagedSchema.parse({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(BasePagedSchema.parse([])).toEqual({ rows: [], total: 0, page: 1, records: 0 });
    for (const [name, schema, value, kind] of baseApiCases) {
      expect(schema.parse(value), name).toBeTruthy();
      const withNull = withSecret(value, kind, 'apiKey', null);
      expect(schema.safeParse(withNull).success, `${name} apiKey null`).toBe(true);
    }
    for (const [name, schema, row] of manageCases) {
      expect(schema.parse(row), name).toBeTruthy();
      expect(schema.safeParse({ ...row, token: null }).success, `${name} token null`).toBe(true);
    }
    expect(MedicinePageSchema.parse({ rows: [], total: 0 }).total).toBe(0);
    expect(ChargeItemPageSchema.parse({ rows: [], total: 0 }).total).toBe(0);
    expect(SysOrgRowsSchema.parse([])).toEqual([]);
    expect(typedRows(MedicineSchema).parse([])).toEqual([]);
    // null thật của 'row'/'any' qua dispatch giữ nguyên.
    expect(baseRowSchemaForAction('User_GetFormJson').parse(null)).toBeNull();
    expect(baseAnySchemaForAction('Home_GetVisitNum').parse(null)).toBeNull();
  });

  it('khóa bí mật non-null mọi biến thể fail ở mọi họ base-api', () => {
    for (const [name, schema, value, kind] of baseApiCases) {
      for (const key of secretKeys) {
        const result = schema.safeParse(withSecret(value, kind, key, 'bi-lo'));
        expect(result.success, `${name} ${key}`).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some((issue) => issue.message.includes('bí mật')),
            `${name} ${key} thông điệp`,
          ).toBe(true);
        }
      }
    }
    // Cấp trang phân trang và nhánh mảng trần của BasePaged cũng chốt.
    for (const key of secretKeys) {
      expect(
        BasePagedSchema.safeParse({
          rows: [{ id: '1' }],
          total: 1,
          page: 1,
          records: 1,
          [key]: 'bi-lo',
        }).success,
        `trang ${key}`,
      ).toBe(false);
      expect(
        BasePagedSchema.safeParse([{ id: '1', [key]: 'bi-lo' }]).success,
        `mảng trần ${key}`,
      ).toBe(false);
    }
  });

  it('khóa bí mật non-null mọi biến thể fail ở mọi họ manage-api', () => {
    for (const [name, schema, row] of manageCases) {
      for (const key of secretKeys) {
        expect(schema.safeParse({ ...row, [key]: 'bi-lo' }).success, `${name} ${key}`).toBe(false);
      }
    }
    for (const key of secretKeys) {
      expect(
        MedicinePageSchema.safeParse({ rows: [{ ypCode: 'YP01' }], total: 1, [key]: 'bi-lo' })
          .success,
        `trang thuốc ${key}`,
      ).toBe(false);
      expect(
        ChargeItemPageSchema.safeParse({ rows: [{ sfxmCode: 'DV01' }], total: 1, [key]: 'bi-lo' })
          .success,
        `trang hạng mục ${key}`,
      ).toBe(false);
      expect(
        SysOrgRowsSchema.safeParse([{ OrganizeId: null, Name: 'Bệnh viện mẫu', [key]: 'bi-lo' }])
          .success,
        `cơ sở ${key}`,
      ).toBe(false);
      expect(
        typedRows(MedicineSchema).safeParse([{ ypCode: 'YP01', [key]: 'bi-lo' }]).success,
        `dòng thuốc ${key}`,
      ).toBe(false);
    }
  });

  it('chuỗi rỗng/0/false vẫn là non-null lệch spec, không giả rỗng', () => {
    for (const [name, schema, value, kind] of baseApiCases) {
      for (const secret of ['', 0, false]) {
        expect(
          schema.safeParse(withSecret(value, kind, 'authorization', secret)).success,
          `${name} ${String(secret)}`,
        ).toBe(false);
      }
    }
    for (const [name, schema, row] of manageCases) {
      for (const secret of ['', 0, false]) {
        expect(
          schema.safeParse({ ...row, cookie: secret }).success,
          `${name} ${String(secret)}`,
        ).toBe(false);
      }
    }
  });

  it('khóa lồng trong trường lạ/mảng cũng fail, null lồng và trường lạ thường giữ nguyên', () => {
    for (const [name, schema, value, kind] of baseApiCases) {
      expect(
        schema.safeParse(withSecret(value, kind, 'truongLa', { nested: [{ 'x-api-key': 'bi-lo' }] }))
          .success,
        name,
      ).toBe(false);
      expect(
        schema.safeParse(withSecret(value, kind, 'truongLa', { nested: [{ cookie: null }], px: 0 }))
          .success,
        `${name} null lồng`,
      ).toBe(true);
    }
    for (const [name, schema, row] of manageCases) {
      expect(
        schema.safeParse({ ...row, truongLa: { nested: [{ Authorization: 'bi-lo' }] } }).success,
        name,
      ).toBe(false);
      expect(
        schema.safeParse({ ...row, truongLa: { nested: [{ apiKey: null }], px: 0 } }).success,
        `${name} null lồng`,
      ).toBe(true);
    }
  });
});
