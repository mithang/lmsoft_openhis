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
    const rows = normalizeNoticeGroups([
      { GroupTag: 'ZKNotice01', GroupName: 'Tin nhan to kiem soat benh an', AppId: 'MRQC' },
      { GroupTag: 'ZKNotice02', GroupName: 'Tin nhan van ban benh an', AppId: 'MRQC' },
      { GroupTag: 'ZKNoticeBl000000', GroupName: 'Tin nhan to kiem soat van ban benh an', AppId: 'MRQC' },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.GroupName).toBe('Tin nhan to kiem soat benh an');
  });

  // dot-2194: dòng thiếu GroupTag/GroupName ([Required] entity+VO)
  // là upstream hỏng → lỗi tường minh, không lọc lặng (xem
  // dot2194-partial-fix147.test.ts cho đối chiếu spec đầy đủ).
  it('normalizeNoticeGroups dòng thiếu định danh → throw, không lọc lặng', () => {
    expect(() => normalizeNoticeGroups([{ GroupTag: '  ', GroupName: null }])).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeGroups([{}])).toThrow(/GroupTag\/GroupName/);
    expect(() =>
      normalizeNoticeGroups([{ GroupTag: 'ZKNotice01', GroupName: 'x' }, { GroupTag: 'ZKNotice02' }]),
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
      normalizeNoticeItems([{ GroupTag: 'ZKNotice01', GroupName: 'Nhom', Title: null, Content: 'y' }]),
    ).toHaveLength(1);
    expect(() => normalizeNoticeItems([{ Title: 'x' }])).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeItems([{ Content: 'y' }])).toThrow(/GroupTag\/GroupName/);
    expect(() => normalizeNoticeItems([{}])).toThrow(/GroupTag\/GroupName/);
  });

  it('isNoDataError chỉ đúng ApiError code 40004', () => {
    expect(isNoDataError(new ApiError('Không tìm thấy dữ liệu khả dụng', { code: 40004 }))).toBe(true);
    expect(isNoDataError(new ApiError('lỗi khác', { code: 500 }))).toBe(false);
    expect(isNoDataError(new Error('40004'))).toBe(false);
    expect(isNoDataError(null)).toBe(false);
  });

  it('summarizeNotice đếm nhóm/hộp tin + AppId phân biệt nguyên văn', () => {
    const s = summarizeNotice(
      [
        { GroupTag: 'ZKNotice01', AppId: 'MRQC' },
        { GroupTag: 'ZKNotice02', AppId: 'MRQC' },
        { GroupTag: 'X', AppId: null },
      ],
      [],
    );
    expect(s).toEqual({ groupCount: 3, inboxCount: 0, groupAppIds: ['MRQC'] });
    expect(summarizeNotice([], [])).toEqual({ groupCount: 0, inboxCount: 0, groupAppIds: [] });
  });
});
