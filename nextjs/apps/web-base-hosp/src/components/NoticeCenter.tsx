'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cellText } from '@/lib/sys-dictionary';
import {
  NOTICE_CENTER_RESPONSE_MAX_LENGTH,
  noticeCenterErrorText,
  noticeCenterState,
  noticeSenderDisplay,
  type NoticeCenterState,
} from '@/lib/notice-center';
import {
  forbiddenRedirectPath,
  noticeIdentityMismatch,
  NOTICE_CLIENT_TIMEOUT_MS,
  parseNoticeJsonText,
  reloadForNoticeIdentityMismatch,
} from '@/lib/notice-client';
import { pagedCountStateLabel } from '@/lib/pagination'; // dot-2730 X-36




/**
 * Thông báo hệ thống chỉ-đọc (dot-130 #143) — dữ liệu thật qua BFF
 * /api/thong-bao (WebAPI.Manage MsgQueue, probe: 3 nhóm AppId MRQC,
 * hộp tin rỗng 40004). Tên nhóm nguyên văn API, không tự dịch.
 * Bảng cuộn ngang trong khung để không tràn trang ở mobile. Không nút ghi.
 */
export function NoticeCenter({ expectedUserCode = '' }: { expectedUserCode?: string }) {
  const [res, setRes] = useState<NoticeCenterState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    // dot-2816: timeout nhu negotiate dot-2686 — BFF/upstream
    // treo tung giu loading vo han, khong co nut thu lai.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), NOTICE_CLIENT_TIMEOUT_MS);
    try {
      const r = await fetch('/api/thong-bao', { signal: abort.signal });
      // dot-2826: seq kiem truoc forbidden — load cu tra 403
      // sau khi load moi (bfcache/thu lai) da bat dau tung
      // redirect /forbidden de phien moi hop le.
      if (seq !== seqRef.current) return;
      // dot-2474 (A067): 403 NO_ORGANIZE terminal -> /forbidden.
      const forbidden = forbiddenRedirectPath(r.status);
      if (forbidden) {
        window.location.assign(forbidden);
        return;
      }
      // dot-2826: tran body truoc JSON.parse nhu negotiate/
      // send dot-2816 (tran rong cho spec hop tin toi da o
      // notice-center), khong parse JSON khong tran.
      const json: unknown = parseNoticeJsonText(
        await r.text().catch(() => ''),
        NOTICE_CENTER_RESPONSE_MAX_LENGTH,
      );
      if (seq !== seqRef.current) return;
      // dot-2473: validator fail-closed thay cast tran.
      const state = r.ok ? noticeCenterState(json) : null;
      // dot-2821: echo danh tinh lech tai khoan dang hien thi
      // (doi tai khoan o tab khac/thieu echo) — khong hien hop
      // tin phien moi duoi header cu; reload de server render
      // lai dung tai khoan, guard chong vong lap trong helper.
      if (state && noticeIdentityMismatch(expectedUserCode, state.user)) {
        if (reloadForNoticeIdentityMismatch()) return;
        setError('Phiên đăng nhập đã thay đổi, vui lòng tải lại trang');
        setRes(null);
      } else if (!state) {
        // dot-2798: sanitize + cat tran text loi BFF nhu
        // duong realtime, khong render nguyen van.
        setError(noticeCenterErrorText(json));
        setRes(null);
      } else {
        setRes(state);
      }
    } catch {
      if (seq !== seqRef.current) return;
      setError('Không kết nối được máy chủ, vui lòng thử lại');
      setRes(null);
    } finally {
      clearTimeout(timer);
      if (seq === seqRef.current) setLoading(false);
    }
  }, [expectedUserCode]);

  useEffect(() => {
    void load();
  }, [load]);

  // dot-2821: bfcache khoi phuc trang (back/forward) sau khi
  // dang xuat/dang nhap tai khoan khac — xoa hop tin phien cu
  // va tai lai theo phien hien tai nhu menu dot-2809.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setRes(null);
      setError(null);
      void load();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [load]);

  const groups = res?.groups ?? [];
  const inbox = res?.inbox ?? [];

  // dot-2730 (review133 X-36): nhãn đếm 3 trạng thái bền vững —
  // trước đây loading/lỗi nhãn trống trơn, tải lại sau thành công
  // giữ tổng cũ suốt lúc tải. Nay loading/lỗi chưa xác định
  // (pagedCountStateLabel showPage:false, thắng res cũ), thành
  // công giữ nguyên văn "N nhóm · hộp tin X".
  const countLabel =
    !loading && !error && res
      ? ` · ${groups.length} nhóm · hộp tin ${res.inboxCount}`
      : ` · ${pagedCountStateLabel({
          loading,
          error: error ?? '',
          total: null,
          unit: 'thông báo',
          page: 1,
          totalPages: null,
          showPage: false,
        })}`;

  return (
    <div className="mt-4">
      <p className="text-xs text-slate-500">
        Nguồn: thông báo từ hệ thống gốc · chỉ đọc
        <span data-testid="thong-bao-count" aria-live="polite">{countLabel}</span>
      </p>

      {loading ? (
        <p role="status" className="mt-4 text-sm text-slate-600" data-testid="thong-bao-loading">
          Đang tải thông báo…
        </p>
      ) : error ? (
        <div role="alert" className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-800" data-testid="thong-bao-error">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-2 min-h-[44px] rounded-md bg-white px-3 py-2 font-medium text-red-800 ring-1 ring-red-300 hover:bg-red-100"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Nhóm thông báo</h2>
          {groups.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600" data-testid="thong-bao-groups-empty">
              Chưa có nhóm thông báo nào được cấu hình cho cơ sở này.
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200" tabIndex={0} role="region" aria-label="Bảng nhóm thông báo (cuộn ngang)">
              <table className="min-w-full text-left text-sm" data-testid="thong-bao-groups">
                <caption className="sr-only">Nhóm thông báo</caption>
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Mã nhóm</th>
                    <th scope="col" className="px-3 py-2 font-medium">Tên nhóm (nguyên văn hệ thống)</th>
                    <th scope="col" className="px-3 py-2 font-medium">Mô tả</th>
                    <th scope="col" className="px-3 py-2 font-medium">Tiêu đề mặc định</th>
                    <th scope="col" className="px-3 py-2 font-medium">Ứng dụng</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((g, i) => (
                    <tr key={`${g.GroupTag}-${i}`} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-mono text-slate-900">{cellText(g.GroupTag)}</td>
                      <td className="px-3 py-2 text-slate-900">{cellText(g.GroupName)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.GroupDesc)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.DefaultTitle)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(g.AppId)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="mt-6 text-lg font-semibold text-slate-900">Hộp tin</h2>
          {res?.inboxTruncated ? (
            <p className="mt-2 text-sm text-amber-800" data-testid="thong-bao-inbox-truncated" aria-live="polite">
              Hộp tin có {res.inboxCount} thông báo, chỉ hiển thị {inbox.length} dòng đầu theo
              thứ tự hệ thống trả về.
            </p>
          ) : null}
          {inbox.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600" data-testid="thong-bao-inbox-empty">
              {/* dot-2798: rong co the do pham vi nguoi nhan/
                  nhom chua chung minh thanh vien (dot-2791),
                  khong chi do AppId — noi trung tinh. */}
              Hộp tin đang trống — chưa có thông báo nào hiển thị cho tài khoản này
              {res?.groupAppIds?.length
                ? ` (các nhóm hiện thuộc ứng dụng ${res.groupAppIds.join(', ')})`
                : ''}
              .
            </p>
          ) : (
            <div className="mt-2 overflow-x-auto rounded-md ring-1 ring-slate-200" tabIndex={0} role="region" aria-label="Bảng hộp tin thông báo (cuộn ngang)">
              <table className="min-w-full text-left text-sm" data-testid="thong-bao-inbox">
                <caption className="sr-only">Hộp tin thông báo</caption>
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Tiêu đề</th>
                    <th scope="col" className="px-3 py-2 font-medium">Nội dung</th>
                    <th scope="col" className="px-3 py-2 font-medium">Nhóm</th>
                    <th scope="col" className="px-3 py-2 font-medium">Người gửi</th>
                    <th scope="col" className="px-3 py-2 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {inbox.map((n, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-3 py-2 text-slate-900">{cellText(n.Title)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.Content)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.GroupName)}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(noticeSenderDisplay(n))}</td>
                      <td className="px-3 py-2 text-slate-600">{cellText(n.CreateTime, 'CreateTime')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
