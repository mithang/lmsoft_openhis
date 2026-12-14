import { describe, expect, it } from 'vitest';
import { ApiError } from '@his-next/api-client';
import {
  isNoDataError,
  normalizeNoticeGroups,
  normalizeNoticeItems,
  summarizeNotice,
} from '@/lib/notice';

describe('notice dot-130 #143', () => {
  it('normalizeNoticeGroups giữ 3 nhóm thật, bỏ dòng trống/null', () => {
    const rows = normalizeNoticeGroups([
      { GroupTag: 'ZKNotice01', GroupName: 'Tin nhan to kiem soat benh an', AppId: 'MRQC' },
      { GroupTag: 'ZKNotice02', GroupName: 'Tin nhan van ban benh an', AppId: 'MRQC' },
      { GroupTag: 'ZKNoticeBl000000', GroupName: 'Tin nhan to kiem soat van ban benh an', AppId: 'MRQC' },
      { GroupTag: '  ', GroupName: null },
      {},
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[0]?.GroupName).toBe('Tin nhan to kiem soat benh an');
  });

  it('normalize rỗng/null/undefined → [] trung thực', () => {
    expect(normalizeNoticeGroups(null)).toEqual([]);
    expect(normalizeNoticeGroups(undefined)).toEqual([]);
    expect(normalizeNoticeGroups([])).toEqual([]);
    expect(normalizeNoticeItems(null)).toEqual([]);
    expect(normalizeNoticeItems([])).toEqual([]);
  });

  it('normalizeNoticeItems bỏ dòng không có Id/NoticeId/Title', () => {
    expect(normalizeNoticeItems([{ Title: 'x' }, { Content: 'y' }, {}])).toHaveLength(1);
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
