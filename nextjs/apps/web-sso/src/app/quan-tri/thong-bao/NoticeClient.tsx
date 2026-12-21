'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useState } from 'react';
import { AppTable } from '@his-next/ui-web';
import { btnCls, btnGhostCls, ssoAdmin } from '@/lib/sso-admin-client';
import { canMarkNoticeRead, clampNoticePage, normalizeNotice, noticePageCount, noticeStuLabel, NOTICE_PAGE_SIZE, type NoticeRow } from '@/lib/sso-admin-shared';

/**
 * Thông báo hệ thống (SysManage/Notice) — dot-142: GetNoticeList thật
 * (msgtype 1=đã nhận, 2=đã gửi; mặc định gốc UnSend 12 tháng khi không lọc)
 * + NoticeStuRead đánh dấu đã đọc (dot-1419: nút chỉ hiện khi
 * NoticeStu=Send(1) như noticeReadProc gốc, không gate hướng thư/role).
 */
/**
 * dot-2105 (partial-fix60): total trần còn sót mẫu dot-2104 —
 * Infinity (JSON 1e999)/NaN/âm/lẻ/chuỗi hiện thô ở dòng "Tổng số"
 * (noticePageCount đã kẹp số trang nhưng không sửa total hiển thị),
 * total nhỏ hơn dòng thật hiện "5 / 2", rows không phải mảng crash
 * .map. Chỉ safe-integer >=0 mới nhận, còn lại lùi số dòng thật;
 * total thật lớn hơn trang giữ nguyên.
 */
export function noticePageState(raw: unknown): { rows: NoticeRow[]; total: number } {
  // dot-2151 (verify145): spec trực tiếp — .NET BaseAPI
  // SsoAdminController.GetNoticeList trả
  // BusResult<PageResponseRow<List<MsgNoticeQueueQueryRspoVO>>>,
  // NoticeQueryPage/GetJoinPageList luôn set rows = List (rỗng thật
  // khi không có thông báo) + total int; BFF sso-admin chuyển nguyên
  // data đó (z.unknown, không validate). Nên raw không phải object,
  // rows thiếu/không phải mảng, hay dòng không phải object là payload
  // hỏng — ném lỗi để load() hiện lỗi (fail-closed) thay vì [] thành
  // "Tổng số: 0" giả hoặc dòng trắng giả qua normalizeNotice.
  // [] thật (kể cả total > 0 khi trang vượt/staff-join lọc hết dòng)
  // giữ nguyên; total hỏng vẫn lùi số dòng thật như dot-2105.
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Dữ liệu thông báo không hợp lệ');
  }
  const r = raw as { total?: unknown; rows?: unknown };
  if (
    !Array.isArray(r.rows) ||
    r.rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))
  ) {
    throw new Error('Dữ liệu thông báo không hợp lệ');
  }
  const rows = r.rows.map(normalizeNotice);
  return {
    rows,
    total:
      typeof r.total === 'number' && Number.isSafeInteger(r.total) && r.total >= 0
        ? Math.max(r.total, rows.length)
        : rows.length,
  };
}

export function NoticeClient() {
  const [msgtype, setMsgtype] = useState(1);
  const [rows, setRows] = useState<NoticeRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  // dot-2036: phân trang thật thay cố định 50 dòng đầu.
  const [page, setPage] = useState(1);

  const load = useCallback(async (type: number, pageNo: number) => {
    setLoading(true); setError(null);
    try {
      const raw = await ssoAdmin<{ total?: number; rows?: unknown[] }>('GetNoticeList', {
        page: {
          offset: (Math.max(1, pageNo) - 1) * NOTICE_PAGE_SIZE, limit: NOTICE_PAGE_SIZE, order: 'desc', sort: 'CreateTime',
          queryParams: { msgtype: type },
        },
      });
      const pageState = noticePageState(raw);
      setRows(pageState.rows);
      setTotal(pageState.total);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Không tải được thông báo'));
      setRows([]); setTotal(0);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(msgtype, page); }, [load, msgtype, page]);

  async function markRead(id: string) {
    setError(null); setMsg(null);
    try {
      await ssoAdmin('NoticeStuRead', { keyValue: id });
      setMsg('Tin nhắn đã đọc');
      await load(msgtype, page);
    } catch (e) {
      setError(friendlyErrorMessage(e, 'Đánh dấu đã đọc thất bại'));
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Loại thông báo">
        <button type="button" role="tab" aria-selected={msgtype === 1} data-testid="notice-tab-in"
          className={msgtype === 1 ? btnCls : btnGhostCls} onClick={() => { setMsgtype(1); setPage(1); }}>Đã nhận</button>
        <button type="button" role="tab" aria-selected={msgtype === 2} data-testid="notice-tab-out"
          className={msgtype === 2 ? btnCls : btnGhostCls} onClick={() => { setMsgtype(2); setPage(1); }}>Đã gửi</button>
      </div>
      {msg ? <p className="mt-3 rounded-md border border-teal-300 bg-teal-50 px-3 py-2 text-sm text-teal-900" data-testid="notice-msg">{msg}</p> : null}
      {error ? <p className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900" data-testid="notice-error">{error}</p> : null}
      <p className="mt-3 text-sm text-slate-600" data-testid="notice-count">
        {loading ? 'Đang tải…' : `Tổng số: ${total} thông báo — trang ${clampNoticePage(page, total)}/${noticePageCount(total)}`}
      </p>
      {noticePageCount(total) > 1 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" data-testid="notice-prev" disabled={loading || page <= 1}
            className={btnGhostCls} onClick={() => setPage((n) => Math.max(1, n - 1))}>Trang trước</button>
          <button type="button" data-testid="notice-next" disabled={loading || page >= noticePageCount(total)}
            className={btnGhostCls} onClick={() => setPage((n) => clampNoticePage(n + 1, total))}>Trang sau</button>
        </div>
      ) : null}
      <div className="mt-2" data-testid="notice-table">
        <AppTable caption="Danh sách thông báo" columns={[
          { key: 'title', header: 'Tiêu đề', render: (r: NoticeRow) => r.title || r.content || '—' },
          { key: 'from', header: msgtype === 1 ? 'Người gửi' : 'Người nhận', render: (r: NoticeRow) => (msgtype === 1 ? r.sendFrom : r.recipient) ?? '—' },
          { key: 'stu', header: 'Trạng thái', render: (r: NoticeRow) => noticeStuLabel(r.noticeStu) },
          { key: 'time', header: 'Thời gian', render: (r: NoticeRow) => r.createTime ?? '—' },
          {
            key: 'act', header: 'Thao tác',
            render: (r: NoticeRow) => canMarkNoticeRead(r) ? (
              <button type="button" className={btnGhostCls} data-testid={`notice-read-${r.id}`} onClick={() => void markRead(r.id)}>
                Đánh dấu đã đọc
              </button>
            ) : '—',
          },
        ]} rows={rows} getRowKey={(r: NoticeRow) => r.id || r.title} />
      </div>
    </div>
  );
}
