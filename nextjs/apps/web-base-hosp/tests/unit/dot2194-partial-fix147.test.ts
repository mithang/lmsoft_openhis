import { describe, expect, it } from 'vitest';
import { normalizeNoticeGroups, normalizeNoticeItems } from '@/lib/notice';

// dot-2194 partial-fix147 (verify187) — web-base-hosp notice fail-closed.
// Spec .NET đối chiếu trực tiếp:
// - MsgNoticeGroupEntity.cs / MsgNoticeGroupVO.cs: GroupTag + GroupName
//   đều [Required] string non-nullable; MsgQueueDmnService.
//   NoticeGroupQuery = GetByWhereWithAttr(entity) → Adapt<List<VO>>;
//   MsgQueueController.GetNoticeGroup Count==0 → FAIL 40004 (BFF map []),
//   SUCCESS luôn List có dòng. Dòng thiếu/trắng 1 trong 2 field là
//   payload lệch spec, không phải dòng hợp lệ để lọc lặng.
// - MsgQueueDmnService.NoticeQuery SQL: inner join Msg_NoticeGroup b
//   on b.Id=a.NoticeGroupId and b.OrganizeId=a.OrganizeId, select
//   b.GroupTag/b.GroupName/b.GroupDesc + Title/Content/... của queue;
//   Id/NoticeId của queue KHÔNG được select (luôn null ở RspoVO),
//   Title là string? nullable ở MsgNoticeQueueEntity. Lọc cũ theo
//   Id/NoticeId/Title bỏ oan dòng thật Title null và lọc lặng dòng
//   hỏng thiếu nhóm. Định danh chứng minh được = GroupTag+GroupName.
// Giữ nguyên: field nullable/optional khác
// (GroupDesc/DefaultTitle/AppId/Title/Content...) nguyên văn.
// (dot-2196 siết tiếp: []/null/undefined tới normalize → throw, vì
// rỗng thật 40004 map [] ở getNoticeGroups/getNoticeInbox, không
// qua normalize; SUCCESS luôn Count>0.)
describe('dot-2194 web-base-hosp notice normalize fail-closed (partial-fix147)', () => {
  // dot-2221: fixture đủ field [Required] theo schema mới.
  const group = {
    Id: 'g1',
    GroupTag: 'ZKNotice01',
    GroupName: 'Tin nhan to kiem soat benh an',
    GroupYwlx: 0,
    NoticeRange: 2,
    AppId: 'MRQC',
    OrganizeId: 'org-1',
    CreateTime: '2023-11-30 21:33:46.497',
    zt: '1',
  };

  it('nhóm thật giữ nguyên văn, kể cả field nullable null', () => {
    const rows = normalizeNoticeGroups([{ ...group, GroupDesc: null, DefaultTitle: null, AppId: null }]);
    expect(rows).toEqual([{ ...group, GroupDesc: null, DefaultTitle: null, AppId: null }]);
  });

  it('nhóm thiếu/trắng GroupTag hoặc GroupName → throw tường minh', () => {
    for (const bad of [
      {},
      { GroupTag: 'ZKNotice01' },
      { GroupName: 'x' },
      { GroupTag: '  ', GroupName: 'x' },
      { GroupTag: 'ZKNotice01', GroupName: ' ' },
      { GroupTag: null, GroupName: 'x' },
      { GroupTag: 'ZKNotice01', GroupName: null },
      null,
    ]) {
      expect(
        () => normalizeNoticeGroups([bad as never]),
        JSON.stringify(bad),
      ).toThrow(/nhóm thông báo.*GroupTag\/GroupName/);
    }
    // 1 dòng hỏng trong danh sách thật cũng fail-closed cả payload,
    // không trả danh sách thiếu dòng giả.
    expect(() => normalizeNoticeGroups([group, {} as never])).toThrow(/GroupTag\/GroupName/);
  });

  it('hộp tin: dòng thật Title null/thiếu Id-NoticeId vẫn giữ (SQL không select Id)', () => {
    const item = {
      GroupTag: 'ZKNotice01',
      GroupName: 'Tin nhan to kiem soat benh an',
      Title: null,
      Content: 'noi dung',
      SendFrom: '000000',
      Recipient: '000001',
      NoticeStu: 0,
      CreateTime: '2023-11-30 21:33:46.497',
      Id: null,
      NoticeId: null,
    };
    expect(normalizeNoticeItems([item])).toEqual([item]);
    expect(
      normalizeNoticeItems([
        {
          GroupTag: 'ZKNotice01',
          GroupName: 'x',
          Title: 't',
          SendFrom: '000000',
          Recipient: '000001',
          NoticeStu: 0,
          CreateTime: '2023-11-30 21:33:46.497',
        },
      ]),
    ).toHaveLength(1);
  });

  it('hộp tin thiếu nhóm join → throw, dù có Title/Id giả danh', () => {
    for (const bad of [
      {},
      { Title: 'x' },
      { Id: 'n1', NoticeId: 'n2', Title: 'x' },
      { GroupTag: 'ZKNotice01', Title: 'x' },
      { GroupName: 'x', Title: 'x' },
      { GroupTag: ' ', GroupName: 'x' },
      null,
    ]) {
      expect(
        () => normalizeNoticeItems([bad as never]),
        JSON.stringify(bad),
      ).toThrow(/hộp tin thông báo.*GroupTag\/GroupName/);
    }
  });

  it('rỗng/null/undefined tới normalize → throw (dot-2196, rỗng thật chỉ qua 40004)', () => {
    expect(() => normalizeNoticeGroups([])).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeGroups(null)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeGroups(undefined)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeItems([])).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeItems(null)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeItems(undefined)).toThrow(/ít nhất 1 dòng/);
  });
});
