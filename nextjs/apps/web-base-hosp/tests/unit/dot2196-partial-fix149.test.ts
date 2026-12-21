import { describe, expect, it } from 'vitest';
import {
  isNoDataError,
  normalizeNoticeGroups,
  normalizeNoticeItems,
  NoticeGroupSchema,
  NoticeItemSchema,
} from '@/lib/notice';
import { typedRows } from '@/lib/manage-api';
import { ApiError } from '@his-next/api-client';

// dot-2196 partial-fix149 (verify189) — web-base-hosp notice
// normalize null→[] siết fail-closed, residual của dot-2194.
// Spec .NET đối chiếu trực tiếp (MsgQueueController.cs):
// - GetNoticeGroupAsync: data = NoticeGroupQuery (Adapt<List<VO>>);
//   data.Count == 0 → BusResult FAIL (40004) "Không tìm thấy dữ
//   liệu khả dụng", Data mặc định null; ngược lại SUCCESS, Data=data.
// - NoticeQueryAsync: data = NoticeQuery (GetListBySqlQuery);
//   Count == 0 → FAIL 40004; ngược lại SUCCESS, Data=data.
// => SUCCESS hợp lệ LUÔN là List non-null có >= 1 dòng. Rỗng thật
// đi đường FAIL 40004 → ApiClient ném ApiError code 40004 →
// getNoticeGroups/getNoticeInbox catch isNoDataError trả [] thẳng,
// không qua normalize. Trước dot-2196: typedRows(...).nullable()
// nhận SUCCESS Data=null và normalize null/undefined/non-array→[]
// (kể cả []), nuốt payload hỏng thành "rỗng trung thực" giả, BFF
// /api/thong-bao trả 200 groupCount/inboxCount=0 thay vì 502.
describe('dot-2196 web-base-hosp notice SUCCESS payload fail-closed (partial-fix149)', () => {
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
  const item = {
    GroupTag: 'ZKNotice01',
    GroupName: 'Tin nhan to kiem soat benh an',
    Title: null,
    SendFrom: '000000',
    Recipient: '000001',
    NoticeStu: 0,
    CreateTime: '2023-11-30 21:33:46.497',
  };

  it('schema typedRows không còn nullable: SUCCESS Data=null/không-mảng bị chặn', () => {
    expect(typedRows(NoticeGroupSchema).safeParse(null).success).toBe(false);
    expect(typedRows(NoticeGroupSchema).safeParse(undefined).success).toBe(false);
    expect(typedRows(NoticeItemSchema).safeParse(null).success).toBe(false);
    expect(typedRows(NoticeItemSchema).safeParse({}).success).toBe(false);
    expect(typedRows(NoticeGroupSchema).safeParse([group]).success).toBe(true);
    expect(typedRows(NoticeItemSchema).safeParse([item]).success).toBe(true);
  });

  it('normalize null/undefined/[]/không-mảng → throw tường minh (cả 2 phía)', () => {
    for (const bad of [null, undefined, [], {}, 'x', 0, true]) {
      expect(() => normalizeNoticeGroups(bad as never), JSON.stringify(bad)).toThrow(
        /nhóm thông báo.*ít nhất 1 dòng/,
      );
      expect(() => normalizeNoticeItems(bad as never), JSON.stringify(bad)).toThrow(
        /hộp tin thông báo.*ít nhất 1 dòng/,
      );
    }
  });

  it('dòng thật (>=1) giữ nguyên văn, Title null vẫn hợp lệ', () => {
    expect(normalizeNoticeGroups([group])).toEqual([group]);
    expect(normalizeNoticeItems([item])).toEqual([item]);
  });

  it('đường rỗng thật duy nhất còn nguyên: FAIL 40004 → isNoDataError', () => {
    expect(isNoDataError(new ApiError('Không tìm thấy dữ liệu khả dụng', { code: 40004 }))).toBe(true);
    expect(isNoDataError(new ApiError('lỗi khác', { code: 10000 }))).toBe(false);
  });
});
