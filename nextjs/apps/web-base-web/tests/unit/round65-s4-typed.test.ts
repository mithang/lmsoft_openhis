import { describe, expect, it } from 'vitest';
import {
  CashPayRowsSchema,
  CashPaySchema,
  DepartRowsSchema,
  DepartSchema,
  DutyStaffRowsSchema,
  DutyStaffSchema,
  FailedCodeMessageRowsSchema,
  FailedCodeMessageSchema,
  MajorClassRowsSchema,
  MajorClassSchema,
  NationRowsSchema,
  NationSchema,
  NationalityRowsSchema,
  NationalitySchema,
  PatiAreaRowsSchema,
  PatiAreaSchema,
  PatientNatureRowsSchema,
  PatientNatureSchema,
  StaffDutyRowsSchema,
  StaffDutySchema,
  SysItemDetailSchema,
  SysItemRowsSchema,
  SysItemSchema,
  WardDeptRelationRowsSchema,
  WardDeptRelationSchema,
} from '@/lib/catalog';

/**
 * Vòng 65 S4 web-base-web — typed fail-closed họ rows catalog
 * còn lỏng secret passthrough (residual vòng 64: vòng 64 chỉ
 * chốt họ rows trong baseapi.ts, mười ba schema dòng catalog
 * trong catalog.ts vẫn .passthrough() trần nên khóa
 * secret/token/password mọi biến thể hoa-thường/gạch dưới/gạch
 * nối, kể cả lồng trong trường lạ/mảng, lọt nguyên văn vào
 * object BFF rồi ra trình duyệt qua route /api/danh-muc).
 * Quy trình 6 bước: Planning (rà residual trên) → Review (spec
 * .NET đã đối chiếu vòng 21–32: entity/VO các họ catalog không
 * có trường mật khẩu/secret/token; .NET bind không phân biệt
 * hoa-thường nên mọi biến thể là một trường; trùng danh tính
 * khác nội dung đã fail ở tầng mảng vòng 26–32, họ không chứng
 * minh duy nhất mã — dân tộc/quan hệ khoa–khu/từ điển — giữ
 * nguyên quyết định spec cũ) → Development (chốt dùng chung
 * mẫu rejectSecretKeys vòng 64: khóa secret chỉ null/thiếu mới
 * là thật, non-null kể cả chuỗi rỗng/0/false fail tường minh;
 * [] rỗng thật, 0/null thật và trường lạ không phải secret giữ
 * nguyên) → Testing (test này đỏ trước, xanh sau + test catalog
 * cũ + tsc phạm vi) → Review (không đăng nhập/build nặng, tiếng
 * Việt có dấu) → Publishing (commit nhánh riêng, không
 * merge/push; parent tích hợp).
 */

const audit = {
  createTime: '0001-01-01T00:00:00',
  creatorCode: null,
  lastModifyTime: null,
  lastModifierCode: null,
};

const depart = {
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
};
const nation = { mzId: 0, mzCode: '01', mzmc: 'Kinh', py: null, zt: null, ...audit };
const nationality = { gjId: 0, gjCode: 'VN', gjmc: 'Việt Nam', py: null, zt: null, ...audit };
const patientNature = {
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
};
const staffDuty = {
  staffId: 's1',
  staffName: 'Nguyễn Văn A',
  staffPY: null,
  staffGh: '0001',
  organizeId: 'org-1',
  dutyCode: 'gatjys',
  dutyName: 'Bác sĩ',
  zt: '1',
  kflb: null,
};
const dutyStaff = {
  staffName: 'Nguyễn Văn A',
  staffPY: null,
  staffGh: '0001',
  ks: 'KS01',
  ksmc: 'Khoa Nội',
  kspy: null,
  dutyCode: null,
};
const patiArea = {
  bqId: 0,
  bqCode: 'BQ01',
  bqmc: 'Khu 1',
  organizeId: 'org-1',
  py: null,
  zt: '1',
};
const wardDept = { ks: 'KS01', ksmc: 'Khoa Nội', kspy: null, bq: 'BQ01', bqmc: 'Khu 1', bqpy: null };
const majorClass = {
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
};
const cashPay = {
  xjzffsbh: 0,
  xjzffs: 'TM',
  xjzffsmc: 'Tiền mặt',
  zhxz: null,
  zt: '1',
  ...audit,
  px: 0,
};
const sysItemDetail = { name: 'Mục một', code: '1', zt: '1' };
const sysItem = { type: 'OrganizeType', items: [sysItemDetail] };
const failedCode = {
  id: 'f1',
  organizeId: 'org-1',
  topOrganizeId: 'org-top',
  code: 'E001',
  msg: 'Lỗi mẫu',
  px: 0,
  createTime: null,
};

const rowCases = [
  ['Depart', DepartSchema, depart],
  ['Nation', NationSchema, nation],
  ['Nationality', NationalitySchema, nationality],
  ['PatientNature', PatientNatureSchema, patientNature],
  ['StaffDuty', StaffDutySchema, staffDuty],
  ['DutyStaff', DutyStaffSchema, dutyStaff],
  ['PatiArea', PatiAreaSchema, patiArea],
  ['WardDeptRelation', WardDeptRelationSchema, wardDept],
  ['MajorClass', MajorClassSchema, majorClass],
  ['CashPay', CashPaySchema, cashPay],
  ['SysItemDetail', SysItemDetailSchema, sysItemDetail],
  ['SysItem', SysItemSchema, sysItem],
  ['FailedCodeMessage', FailedCodeMessageSchema, failedCode],
] as const;

const rowsCases = [
  ['DepartRows', DepartRowsSchema, depart],
  ['NationRows', NationRowsSchema, nation],
  ['NationalityRows', NationalityRowsSchema, nationality],
  ['PatientNatureRows', PatientNatureRowsSchema, patientNature],
  ['StaffDutyRows', StaffDutyRowsSchema, staffDuty],
  ['DutyStaffRows', DutyStaffRowsSchema, dutyStaff],
  ['PatiAreaRows', PatiAreaRowsSchema, patiArea],
  ['WardDeptRelationRows', WardDeptRelationRowsSchema, wardDept],
  ['MajorClassRows', MajorClassRowsSchema, majorClass],
  ['CashPayRows', CashPayRowsSchema, cashPay],
  ['SysItemRows', SysItemRowsSchema, sysItem],
  ['FailedCodeMessageRows', FailedCodeMessageRowsSchema, failedCode],
] as const;

const secretKeys = [
  'password',
  'UserPassword',
  'user_password',
  'passwd',
  'secret',
  'secretKey',
  'userSecretkey',
  'appSecret',
  'client_secret',
  'token',
  'access_token',
  'refreshToken',
  'privateKey',
];

describe('vòng 65 S4 — catalog chặn secret passthrough', () => {
  it('dòng hợp lệ, [] rỗng thật, 0/null thật, trường lạ không phải secret giữ nguyên', () => {
    for (const [name, schema, row] of rowCases) {
      const parsed = schema.safeParse({ ...row, ghiChuLa: 'giữ nguyên', password: null });
      expect(parsed.success, name).toBe(true);
      if (parsed.success) {
        expect((parsed.data as Record<string, unknown>)['ghiChuLa'], name).toBe('giữ nguyên');
        expect((parsed.data as Record<string, unknown>)['password'], name).toBeNull();
      }
    }
    for (const [name, schema, row] of rowsCases) {
      expect(schema.safeParse([]).success, name).toBe(true);
      expect(schema.safeParse([row]).success, name).toBe(true);
    }
    // 0 thật không bị biến thành thiếu/rỗng.
    expect(NationSchema.parse(nation).mzId).toBe(0);
    expect(DepartSchema.parse(depart).mzzybz).toBe(0);
    expect(CashPaySchema.parse(cashPay).px).toBe(0);
    expect(FailedCodeMessageSchema.parse(failedCode).createTime).toBeNull();
  });

  it('khóa secret non-null mọi biến thể ở cấp dòng bị chặn fail-closed', () => {
    for (const [name, schema, row] of rowCases) {
      for (const key of secretKeys) {
        for (const value of ['bi-mat', '', 0, false]) {
          const parsed = schema.safeParse({ ...row, [key]: value });
          expect(parsed.success, `${name}.${key}=${JSON.stringify(value)}`).toBe(false);
        }
      }
    }
  });

  it('secret lồng trong trường lạ/mảng/mục con từ điển bị chặn', () => {
    expect(DepartSchema.safeParse({ ...depart, extra: { access_token: 'x' } }).success).toBe(false);
    expect(NationSchema.safeParse({ ...nation, extra: [{ secretKey: 'x' }] }).success).toBe(false);
    expect(
      SysItemSchema.safeParse({
        type: 'OrganizeType',
        items: [{ ...sysItemDetail, password: 'x' }],
      }).success,
    ).toBe(false);
    expect(
      SysItemSchema.safeParse({ ...sysItem, extra: { nested: { refresh_token: 'x' } } }).success,
    ).toBe(false);
    // Secret null lồng vẫn là null thật, giữ nguyên.
    expect(DepartSchema.safeParse({ ...depart, extra: { token: null } }).success).toBe(true);
  });

  it('tầng mảng: secret non-null trong dòng bị chặn, [] vẫn qua', () => {
    for (const [name, schema, row] of rowsCases) {
      expect(schema.safeParse([{ ...row, clientSecret: 'x' }]).success, name).toBe(false);
      expect(schema.safeParse([]).success, name).toBe(true);
    }
  });

  it('trùng danh tính khác nội dung fail-closed ở tầng mảng', () => {
    expect(
      DepartRowsSchema.safeParse([depart, { ...depart, name: 'Khoa khác' }]).success,
    ).toBe(false);
    expect(
      NationalityRowsSchema.safeParse([nationality, { ...nationality, gjmc: 'Khác' }]).success,
    ).toBe(false);
    expect(
      PatientNatureRowsSchema.safeParse([patientNature, { ...patientNature, brxzmc: 'Khác' }])
        .success,
    ).toBe(false);
    expect(
      StaffDutyRowsSchema.safeParse([staffDuty, { ...staffDuty, dutyName: 'Khác' }]).success,
    ).toBe(false);
    expect(PatiAreaRowsSchema.safeParse([patiArea, { ...patiArea, bqmc: 'Khác' }]).success).toBe(
      false,
    );
    expect(
      MajorClassRowsSchema.safeParse([majorClass, { ...majorClass, dlmc: 'Khác' }]).success,
    ).toBe(false);
    expect(CashPayRowsSchema.safeParse([cashPay, { ...cashPay, xjzffsmc: 'Khác' }]).success).toBe(
      false,
    );
    expect(
      FailedCodeMessageRowsSchema.safeParse([
        failedCode,
        { ...failedCode, id: 'F1 ', msg: 'Khác' },
      ]).success,
    ).toBe(false);
  });
});
