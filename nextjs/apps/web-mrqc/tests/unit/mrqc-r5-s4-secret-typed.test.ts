import { describe, expect, it } from 'vitest';
import {
  AppTokenSchema,
  BllxDataSchema,
  BllxRecordSchema,
  BllxTreeDataSchema,
  BllxTreeRecordSchema,
  BlmbDataSchema,
  BlmbRecordSchema,
  CenterBlwsNodeSchema,
  CenterDiagSchema,
  CenterPatientSchema,
  DoctorAdviceSchema,
  DrgGroupResultSchema,
  HisDoctorSchema,
  InspectionExamSchema,
  MsgNoticeQueueSchema,
  NoticeGroupSchema,
  SentNoticeSchema,
  typedRows,
} from '@/lib/manage-api';
import {
  ApplyListSchema,
  DutyStaffSchema,
  GetTokenDataSchema,
  MedicalApplySchema,
  QcItemSchema,
  ScoreItemSchema,
  SysConfigSchema,
  SysConfigSubmitResultSchema,
} from '@/lib/mrqc-api';
import { SysUserPageDataSchema, SysUserRowSchema, toPublicUser } from '@/lib/users';
import { ClientsDataEnumItemSchema, ClientsDataEnumsSchema } from '@/lib/clients-data';

/**
 * mrqc vòng 5 S4 — đóng residual vòng 4 (baseapi.ts đã chặn bí mật
 * non-null mọi cấp) cho họ passthrough còn lại: manage-api
 * (bệnh nhân/chẩn đoán/cây bệnh án/y lệnh/loại-mẫu bệnh án/thông
 * báo/nhóm thông báo/cận lâm sàng/tin đã gửi/bác sĩ + wrapper cây
 * + DRG), mrqc-api (đơn xin + wrapper trang/hạng mục QC/điểm/chức
 * vụ/cấu hình + kết quả ghi cấu hình), users (dòng + wrapper
 * trang), clients-data enum.
 * Trước: field bí mật lạ non-null (apiKey/authorization/cookie/
 * sessionId/client_secret/privateKey/credential..., kể cả
 * ''/0/false/[]) lọt passthrough rồi qua stripPayload (denylist
 * hẹp không phủ các tên này); bí mật lồng trong field khai báo sai
 * kiểu bị nullableStr/optStr transform thành null lặng lẽ; DRG
 * (r3) chưa quét chuỗi JSON lồng; users toPublicUser xóa thầm
 * userPassword/userSecretkey non-null thay vì báo lệch spec
 * (vendor trả null thật). Riêng AppToken/GetTokenData: Token/token
 * cấp trên cùng là giá trị hợp lệ duy nhất được giữ, field bí mật
 * lạ khác vẫn chặn.
 * Sau: bí mật non-null mọi cấp (lồng object/mảng/chuỗi JSON tối đa
 * 5 lớp, vượt giới hạn fail-closed) fail tường minh; []/0/null/
 * false nghiệp vụ thật, bí mật null/thiếu, extra lành tính
 * passthrough, ContentData JSON hợp lệ giữ nguyên.
 */
const SECRETS: Record<string, unknown>[] = [
  { apiKey: 'k' },
  { Authorization: 'Bearer x' },
  { client_secret: '' },
  { accessToken: 0 },
  { password: false },
  { privateKey: [] },
  { sessionId: 's' },
  { meta: { cookie: 'c' } },
  { meta: [{ credential: 'x' }] },
  { meta: '{"apiKey":"k"}' },
  { meta: JSON.stringify(JSON.stringify({ refresh_token: 'r' })) },
];

const ROWS = [
  { name: 'CenterPatient', schema: CenterPatientSchema, row: { Zyh: '01000', Xm: 'Nguyen Van A', Sex: 0, TotalFee: 0, Sfzh: null } },
  { name: 'CenterDiag', schema: CenterDiagSchema, row: { Zyh: '01000', ZdOrder: 0, Zddm: null } },
  { name: 'CenterBlwsNode', schema: CenterBlwsNodeSchema, row: { Id: 'n1', Blzt: 0, IsRoot: 0, Blmc: null } },
  { name: 'DoctorAdvice', schema: DoctorAdviceSchema, row: { Yzmc: 'Thuoc', Yzzt: 0, Sl: 0, Tzsj: null } },
  { name: 'BllxTreeRecord', schema: BllxTreeRecordSchema, row: { Id: 't1', bllx: '1', isroot: 0, parentId: null } },
  { name: 'BllxRecord', schema: BllxRecordSchema, row: { Id: 't1', Bllx: '1', IsRoot: 0, ParentId: null } },
  { name: 'BlmbRecord', schema: BlmbRecordSchema, row: { Id: 'm1', Mbbm: 'MB01', Bllx: null } },
  { name: 'MsgNoticeQueue', schema: MsgNoticeQueueSchema, row: { Id: 'q1', NoticeStu: 0, px: 0, Title: null, ContentData: '{"xm":"A","jzh":"01000"}' } },
  { name: 'NoticeGroup', schema: NoticeGroupSchema, row: { Id: 'g1', GroupTag: 'ZKNotice01', GroupYwlx: 0, DefaultContentData: '' } },
  { name: 'InspectionExam', schema: InspectionExamSchema, row: { Sqdh: 'SQ01', Xm: null } },
  { name: 'SentNotice', schema: SentNoticeSchema, row: { Id: 'q1', NoticeStu: 0, GroupTag: 'ZKNotice01', RecipientName: null } },
  { name: 'HisDoctor', schema: HisDoctorSchema, row: { RYDM: 'BS01', RYXM: null } },
  { name: 'MedicalApply', schema: MedicalApplySchema, row: { Id: 'a1', ApplyType: 0, ApplyStatus: 0, PatName: null } },
  { name: 'QcItem', schema: QcItemSchema, row: { Id: 0, Code: 'QC01', Score: 0, zt: '1', Remark: null } },
  { name: 'ScoreItem', schema: ScoreItemSchema, row: { Zyh: '01000', qxs: 0, ysc: 0, Score: 0, Name: null } },
  { name: 'DutyStaff', schema: DutyStaffSchema, row: { StaffGh: '000000', StaffName: null } },
  { name: 'SysConfig', schema: SysConfigSchema, row: { Id: 'c1', Code: 'CFG', Value: '', px: 0, Memo: null } },
  { name: 'SysUserRow', schema: SysUserRowSchema, row: { gh: null, name: null, id: 'u1', topOrganizeId: 'o1', account: '000000', locked: false, zt: '1', userPassword: null, userSecretkey: null } },
  { name: 'ClientsDataEnumItem', schema: ClientsDataEnumItemSchema, row: { Name: 'xjbl', Value: 0, Desc: 'Ho so moi' } },
] as const;

describe('mrqc r5 s4 — họ passthrough manage/mrqc/users chặn bí mật non-null', () => {
  it('dòng thật + 0/null/false nghiệp vụ + bí mật null + extra lành tính giữ nguyên', () => {
    for (const { schema, row } of ROWS) {
      expect(schema.parse(row)).toMatchObject(row);
      expect(schema.safeParse({ ...row, apiKey: null, meta: { token: null }, extra: [] }).success).toBe(true);
      expect(typedRows(schema as never).parse([])).toEqual([]);
    }
  });

  it.each(ROWS.map((r) => [r.name, r] as const))(
    '%s: bí mật non-null mọi cấp fail (kể cả rỗng/0/false/lồng/chuỗi JSON)',
    (_name, { schema, row }) => {
      for (const secret of SECRETS) {
        expect(schema.safeParse({ ...row, ...secret }).success, JSON.stringify(secret)).toBe(false);
      }
    },
  );

  it('bí mật lồng trong field khai báo sai kiểu không bị transform nuốt thành null', () => {
    expect(CenterPatientSchema.safeParse({ Xm: { apiKey: 'k' } }).success).toBe(false);
    expect(QcItemSchema.safeParse({ Name: [{ sessionId: 's' }] }).success).toBe(false);
    expect(SysUserRowSchema.safeParse({ name: '{"password":"x"}' }).success).toBe(false);
    // Sai kiểu lành tính vẫn thành null như cũ (dot-2073/2075).
    expect(CenterPatientSchema.parse({ Xm: { v: 1 } }).Xm).toBeNull();
  });

  it('wrapper cây loại/mẫu bệnh án + trang đơn xin: bí mật cấp trên/dòng fail, rỗng thật giữ', () => {
    expect(BllxTreeDataSchema.parse({ bllxmbRecord: null })).toEqual({ bllxmbRecord: [] });
    expect(BllxDataSchema.parse({ bllxRecord: [] })).toEqual({ bllxRecord: [] });
    expect(BlmbDataSchema.parse({})).toEqual({ blmbRecord: [] });
    for (const [schema, key] of [
      [BllxTreeDataSchema, 'bllxmbRecord'],
      [BllxDataSchema, 'bllxRecord'],
      [BlmbDataSchema, 'blmbRecord'],
    ] as const) {
      expect(schema.safeParse({ [key]: [], apiKey: 'k' }).success).toBe(false);
      expect(schema.safeParse({ [key]: [{ Id: 'x', sessionId: 's' }] }).success).toBe(false);
      expect(schema.safeParse({ [key]: [], apiKey: null }).success).toBe(true);
    }
    const apply = { rows: [], total: 0, page: 1, records: 0 };
    expect(ApplyListSchema.parse(apply)).toMatchObject(apply);
    expect(ApplyListSchema.safeParse({ ...apply, meta: { authorization: 'Bearer x' } }).success).toBe(false);
    expect(ApplyListSchema.safeParse({ ...apply, rows: [{ Id: 'a1', apiKey: 'k' }], total: 1, records: 1 }).success).toBe(false);
    expect(ApplyListSchema.safeParse({ ...apply, apiKey: null }).success).toBe(true);
  });

  it('DRG: quét cả chuỗi JSON lồng (residual r3), record null/0/[] thật giữ', () => {
    const drg = { Index: '01000', status: 'ok', messages: [], mdc: '0000', adrg: '00', drg: '0000', record: null };
    expect(DrgGroupResultSchema.parse(drg)).toMatchObject(drg);
    expect(DrgGroupResultSchema.safeParse({ ...drg, meta: '{"apiKey":"k"}' }).success).toBe(false);
    expect(DrgGroupResultSchema.safeParse({ ...drg, messages: ['{"token":"t"}'] }).success).toBe(false);
  });

  it('token hợp lệ cấp trên cùng giữ, field bí mật lạ khác chặn', () => {
    expect(AppTokenSchema.parse({ Token: 'abc.def', expires: 0 })).toMatchObject({ Token: 'abc.def' });
    expect(AppTokenSchema.safeParse({ Token: 'abc', apiKey: 'k' }).success).toBe(false);
    expect(AppTokenSchema.safeParse({ Token: 'abc', meta: { token: 't' } }).success).toBe(false);
    expect(GetTokenDataSchema.parse({ token: 'guid-1' })).toMatchObject({ token: 'guid-1' });
    expect(GetTokenDataSchema.safeParse({ token: 'guid-1', password: 'x' }).success).toBe(false);
  });

  it('kết quả ghi cấu hình + enum ClientsData: bí mật lạ chặn, 0 thật giữ', () => {
    expect(SysConfigSubmitResultSchema.parse({ code: 'CFG', updated: 1 })).toMatchObject({ updated: 1 });
    expect(SysConfigSubmitResultSchema.safeParse({ code: 'CFG', updated: 1, sessionId: 's' }).success).toBe(false);
    const enums = [{ Type: 'ApplyTypeEnum', Items: [{ Name: 'xjbl', Value: 0, Desc: 'Ho so moi' }] }];
    expect(ClientsDataEnumsSchema.parse(enums)).toMatchObject(enums);
    expect(ClientsDataEnumsSchema.safeParse([{ ...enums[0], apiKey: 'k' }]).success).toBe(false);
    expect(ClientsDataEnumsSchema.safeParse([{ Type: 'ApplyTypeEnum', Items: [{ ...enums[0].Items[0], token: 't' }] }]).success).toBe(false);
  });

  it('users: userPassword/userSecretkey non-null fail tường minh, null thật qua và bị loại khỏi output', () => {
    const user = { id: 'u1', topOrganizeId: 'o1', account: '000000', locked: false, userPassword: null, userSecretkey: null };
    expect(() => toPublicUser({ ...user, userPassword: 'hash' })).toThrow();
    expect(() => toPublicUser({ ...user, userSecretkey: 0 })).toThrow();
    const pub = toPublicUser(user) as Record<string, unknown>;
    expect(pub).not.toHaveProperty('userPassword');
    expect(pub).not.toHaveProperty('userSecretkey');
    expect(pub).toMatchObject({ account: '000000', locked: false });

    const page = SysUserPageDataSchema(0, 1);
    expect(page.parse({ total: 0, rows: [] })).toEqual({ total: 0, rows: [] });
    expect(page.parse({ total: 1, rows: [user] }).total).toBe(1);
    expect(page.safeParse({ total: 0, rows: [], apiKey: 'k' }).success).toBe(false);
    expect(page.safeParse({ total: 1, rows: [{ ...user, sessionId: 's' }] }).success).toBe(false);
    expect(page.safeParse({ total: 0, rows: [], apiKey: null }).success).toBe(true);
  });
});
