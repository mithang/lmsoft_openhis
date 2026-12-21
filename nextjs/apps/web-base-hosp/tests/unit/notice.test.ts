import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  isNoDataError,
  normalizeNoticeGroups,
  normalizeNoticeItems,
  summarizeNotice,
} from '@/lib/notice';

describe('notice dot-130 #143', () => {
  it('normalizeNoticeGroups giữ 3 nhóm thật nguyên văn', () => {
    // dot-2221: fixture đủ field [Required] VO/IEntity.
    const base = {
      GroupYwlx: 0,
      NoticeRange: 2,
      AppId: 'MRQC',
      OrganizeId: 'org-1',
      CreateTime: '2023-11-30 21:33:46.497',
      zt: '1',
    };
    const rows = normalizeNoticeGroups([
      { ...base, Id: 'g1', GroupTag: 'ZKNotice01', GroupName: 'Tin nhan to kiem soat benh an' },
      { ...base, Id: 'g2', GroupTag: 'ZKNotice02', GroupName: 'Tin nhan van ban benh an' },
      {
        ...base,
        Id: 'g3',
        GroupTag: 'ZKNoticeBl000000',
        GroupName: 'Tin nhan to kiem soat van ban benh an',
      },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.GroupName).toBe('Tin nhan to kiem soat benh an');
  });

  // dot-2194: dòng thiếu GroupTag/GroupName ([Required] entity+VO)
  // là upstream hỏng → lỗi tường minh, không lọc lặng (xem
  // dot2194-partial-fix147.test.ts cho đối chiếu spec đầy đủ).
  it('normalizeNoticeGroups dòng thiếu định danh → throw, không lọc lặng', () => {
    expect(() =>
      normalizeNoticeGroups([{ GroupTag: '  ', GroupName: null } as never]),
    ).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeGroups([{} as never])).toThrow(/GroupTag\/GroupName/);
    expect(() =>
      normalizeNoticeGroups([
        { GroupTag: 'ZKNotice01', GroupName: 'x' },
        { GroupTag: 'ZKNotice02' },
      ] as never),
    ).toThrow(/GroupTag\/GroupName/);
  });

  // dot-2196: SUCCESS của MsgQueue luôn Count>0; rỗng thật chỉ qua
  // FAIL 40004 map [] ở getNoticeGroups/getNoticeInbox (không qua
  // normalize) — null/undefined/[] tới normalize là payload hỏng.
  it('normalize rỗng/null/undefined → throw, không giả rỗng trung thực', () => {
    expect(() => normalizeNoticeGroups(null)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeGroups(undefined)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeGroups([])).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeItems(null)).toThrow(/ít nhất 1 dòng/);
    expect(() => normalizeNoticeItems([])).toThrow(/ít nhất 1 dòng/);
  });

  // dot-2194: NoticeQuery SQL không select Id/NoticeId, Title
  // nullable — định danh dòng là GroupTag+GroupName từ inner join.
  it('normalizeNoticeItems giữ dòng Title null có nhóm, throw khi thiếu nhóm', () => {
    expect(
      normalizeNoticeItems([
        {
          GroupTag: 'ZKNotice01',
          GroupName: 'Nhom',
          Title: null,
          Content: 'y',
          SendFrom: '000000',
          Recipient: '000001',
          NoticeStu: 0,
          CreateTime: '2023-11-30 21:33:46.497',
        },
      ]),
    ).toHaveLength(1);
    expect(() => normalizeNoticeItems([{ Title: 'x' } as never])).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeItems([{ Content: 'y' } as never])).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeItems([{} as never])).toThrow(/GroupTag\/GroupName/);
  });

  it('isNoDataError chỉ đúng ApiError code 40004', () => {
    expect(isNoDataError(new ApiError('Không tìm thấy dữ liệu khả dụng', { code: 40004 }))).toBe(true);
    expect(isNoDataError(new ApiError('lỗi khác', { code: 500 }))).toBe(false);
    expect(isNoDataError(new Error('40004'))).toBe(false);
    expect(isNoDataError(null)).toBe(false);
  });

  it('summarizeNotice đếm nhóm/hộp tin + AppId phân biệt nguyên văn', () => {
    const s = summarizeNotice(
      // dot-2221: summarizeNotice chỉ nhận Pick<AppId>.
      [{ AppId: 'MRQC' }, { AppId: 'MRQC' }, { AppId: null }],
      [],
    );
    expect(s).toEqual({ groupCount: 3, inboxCount: 0, groupAppIds: ['MRQC'] });
    expect(summarizeNotice([], [])).toEqual({ groupCount: 0, inboxCount: 0, groupAppIds: [] });
  });
});
