import { describe, expect, it } from 'vitest';
import { noticePageState } from '@/app/quan-tri/thong-bao/NoticeClient';

// dot-2151 (verify145): NoticeClient rows payload lạ fail-closed,
// không rỗng giả. Spec: .NET SsoAdminController.GetNoticeList ->
// BusResult<PageResponseRow<List<MsgNoticeQueueQueryRspoVO>>>
// (rows luôn List, total int; NoticeQueryPage/GetJoinPageList set
// rows = kết quả ToPageListAsync, staff-join chỉ có thể lọc bớt
// dòng nên total >= rows.length, rows [] với total > 0 là thật);
// BFF /api/quan-tri/sso-admin chuyển nguyên data (z.unknown).
describe('dot-2151 noticePageState fail-closed (web-sso)', () => {
  it('[] thật giữ nguyên rỗng, kể cả total > 0 (trang vượt/staff-join lọc hết)', () => {
    expect(noticePageState({ total: 0, rows: [] })).toEqual({ rows: [], total: 0 });
    expect(noticePageState({ total: 25, rows: [] })).toEqual({ rows: [], total: 25 });
  });

  it('rows object thật + total thật giữ nguyên qua normalizeNotice', () => {
    const st = noticePageState({
      total: 125,
      rows: [{ Id: 'n1', Title: 'Họp giao ban', NoticeStu: 1 }],
    });
    expect(st.total).toBe(125);
    expect(st.rows).toHaveLength(1);
    expect(st.rows[0]).toMatchObject({ id: 'n1', title: 'Họp giao ban', noticeStu: 1 });
  });

  it('raw không phải plain object ném lỗi, không thành Tổng số 0 giả', () => {
    for (const bad of [null, undefined, 'x', 5, true, [{ id: '1' }]]) {
      expect(() => noticePageState(bad)).toThrow('Dữ liệu thông báo không hợp lệ');
    }
  });

  it('rows thiếu/không phải mảng ném lỗi, không nuốt thành []', () => {
    for (const bad of [{ total: 25 }, { total: 0, rows: null }, { rows: 'x' }, { rows: { id: '1' } }, { rows: 5 }]) {
      expect(() => noticePageState(bad)).toThrow('Dữ liệu thông báo không hợp lệ');
    }
  });

  it('dòng không phải object ném lỗi, không thành dòng trắng giả', () => {
    for (const badRow of [null, 5, 'x', [{ id: '1' }], undefined]) {
      expect(() => noticePageState({ total: 1, rows: [badRow] })).toThrow(
        'Dữ liệu thông báo không hợp lệ',
      );
      expect(() => noticePageState({ total: 2, rows: [{ id: '1' }, badRow] })).toThrow(
        'Dữ liệu thông báo không hợp lệ',
      );
    }
  });

  it('total hỏng vẫn lùi số dòng thật (dot-2105 giữ nguyên)', () => {
    expect(noticePageState({ total: '25', rows: [{ id: '1' }] }).total).toBe(1);
    expect(noticePageState({ rows: [] }).total).toBe(0);
  });
});
