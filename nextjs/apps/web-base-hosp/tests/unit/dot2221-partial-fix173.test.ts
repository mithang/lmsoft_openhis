import { describe, expect, it } from 'vitest';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';

// dot-2221 partial-fix173 (verify213) — web-base-hosp notice
// field-level optStr/optNum fail-closed cho field [Required]/
// non-nullable. Spec .NET đối chiếu trực tiếp:
// - MsgQueueController.GetNoticeGroupAsync ->
//   BusResult<List<MsgNoticeGroupVO>>; MsgQueueDmnService.
//   NoticeGroupQuery = GetByWhereWithAttr(MsgNoticeGroupEntity)
//   -> Adapt<List<MsgNoticeGroupVO>>. MsgNoticeGroupVO:
//   [Required] string Id/GroupTag/GroupName, [Required] int
//   GroupYwlx/NoticeRange, string? GroupDesc/DefaultTitle/AppId;
//   kế thừa IEntity: [Required] string OrganizeId/zt, [Required]
//   DateTime CreateTime (JSON chuỗi). Probe thật 3 nhóm khớp:
//   GroupYwlx=0, NoticeRange=2, CreateTime "2023-11-30 21:33:46.497",
//   zt="1", OrganizeId/Id GUID không trắng.
// - MsgQueueController.NoticeQueryAsync ->
//   BusResult<List<MsgNoticeQueueQueryRspoVO>>; MsgQueueDmnService.
//   NoticeQuery SQL select b.GroupTag,b.GroupName,b.GroupDesc,
//   Title,Content,...,SendFrom,NoticeGroupId,GroupYwlx,
//   NoticeRange,QueueExecType,ExecCron,RecipientType,Recipient,
//   NoticeStu,b.CreateTime. MsgNoticeQueueEntity: [Required]
//   string SendFrom/Recipient, int NoticeStu non-nullable,
//   string? Title/Content. Id/NoticeId/SendFromName/
//   RecipientName/AppId/AppName/zt không được select -> null/
//   thiếu hợp lệ, giữ optStr/looseStr.
// Trước dot-2221 field bắt buộc qua optStr/optNum/looseStr:
// thiếu/null/trắng/sai kiểu thành null giả, số ở field string bị
// ép thành chuỗi, số lẻ ở field int lọt qua, BFF trả 200. Nay
// schema fail -> ApiClient ném -> /api/thong-bao 502 tường minh.
// Rỗng thật vẫn FAIL 40004 -> [] (không qua schema dòng, dot-2196).
const group = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Tin nhan to kiem soat benh an',
  GroupDesc: 'Chuyen dung he thong kiem soat',
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: 'Ban co tin nhan kiem soat moi can xem',
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};
const item = {
  Id: null,
  NoticeId: null,
  GroupTag: 'ZKNotice01',
  GroupName: 'Tin nhan to kiem soat benh an',
  Title: null,
  Content: 'noi dung',
  SendFrom: '000000',
  SendFromName: null,
  Recipient: '000001',
  RecipientName: null,
  NoticeStu: 0,
  AppId: null,
  AppName: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};

describe('dot-2221 web-base-hosp notice field-level fail-closed (partial-fix173)', () => {
  it('dòng hợp lệ giữ nguyên: int 0, nullable null, field không select null', () => {
    expect(NoticeGroupSchema.parse(group)).toEqual(group);
    expect(
      NoticeGroupSchema.parse({ ...group, GroupDesc: null, DefaultTitle: null, AppId: null }),
    ).toMatchObject({ GroupDesc: null, DefaultTitle: null, AppId: null, GroupYwlx: 0 });
    expect(NoticeItemSchema.parse(item)).toEqual(item);
  });

  it('nhóm: field [Required] string thiếu/null/trắng/sai kiểu -> fail, không null giả', () => {
    for (const field of ['Id', 'GroupTag', 'GroupName', 'OrganizeId', 'CreateTime', 'zt'] as const) {
      for (const bad of [undefined, null, '', '  ', 5, true, {}, []]) {
        const row: Record<string, unknown> = { ...group };
        if (bad === undefined) delete row[field];
        else row[field] = bad;
        expect(NoticeGroupSchema.safeParse(row).success, `${field}=${JSON.stringify(bad)}`).toBe(false);
      }
    }
  });

  it('nhóm: [Required] int thiếu/null/chuỗi-số/lẻ/NaN/Infinity/sai kiểu -> fail', () => {
    for (const field of ['GroupYwlx', 'NoticeRange'] as const) {
      for (const bad of [undefined, null, '0', 0.5, NaN, Infinity, true, {}, []]) {
        const row: Record<string, unknown> = { ...group };
        if (bad === undefined) delete row[field];
        else row[field] = bad;
        expect(NoticeGroupSchema.safeParse(row).success, `${field}=${String(bad)}`).toBe(false);
      }
    }
  });

  it('hộp tin: SendFrom/Recipient/GroupTag/GroupName/CreateTime bắt buộc, NoticeStu int', () => {
    for (const field of ['GroupTag', 'GroupName', 'SendFrom', 'Recipient', 'CreateTime'] as const) {
      for (const bad of [undefined, null, '', ' ', 7, false, {}, []]) {
        const row: Record<string, unknown> = { ...item };
        if (bad === undefined) delete row[field];
        else row[field] = bad;
        expect(NoticeItemSchema.safeParse(row).success, `${field}=${JSON.stringify(bad)}`).toBe(false);
      }
    }
    for (const bad of [undefined, null, '1', 1.5, NaN, Infinity, true, {}]) {
      const row: Record<string, unknown> = { ...item };
      if (bad === undefined) delete row['NoticeStu'];
      else row['NoticeStu'] = bad;
      expect(NoticeItemSchema.safeParse(row).success, `NoticeStu=${String(bad)}`).toBe(false);
    }
  });

  it('field nullable/không-select sai kiểu vẫn thành null, không vỡ dòng thật', () => {
    expect(
      NoticeGroupSchema.parse({ ...group, GroupDesc: true, DefaultTitle: {}, AppId: [] }),
    ).toMatchObject({ GroupDesc: null, DefaultTitle: null, AppId: null });
    expect(
      NoticeItemSchema.parse({ ...item, Id: true, Title: Infinity, Content: {}, zt: Infinity }),
    ).toMatchObject({ Id: null, Title: null, Content: null, zt: null });
  });
});
