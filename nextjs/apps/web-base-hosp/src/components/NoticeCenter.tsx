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
    // dot-2816: timeout như negotiate dot-2686 — BFF/upstream
    // treo từng giữ loading vo hạn, không có nút thu lai.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), NOTICE_CLIENT_TIMEOUT_MS);
    try {
      const r = await fetch('/api/thong-bao', { signal: abort.signal });
      // dot-2826: seq kiểm trước forbidden — load cu tra 403
      // sau khi load mới (bfcache/thu lai) đã bắt đầu từng
      // redirect /forbidden để phiên mới hợp lệ.
      if (seq !== seqRef.current) return;
      // dot-2474 (A067): 403 NO_ORGANIZE terminal -> /forbidden.
      const forbidden = forbiddenRedirectPath(r.status);
      if (forbidden) {
        window.location.assign(forbidden);
        return;
      }
      // dot-2826: trần body trước JSON.parse như negotiate/
      // send dot-2816 (trần rỗng cho spec hộp tin tối đa o
      // notice-center), không parse JSON không trần.
      const json: unknown = parseNoticeJsonText(
        await r.text().catch(() => ''),
        NOTICE_CENTER_RESPONSE_MAX_LENGTH,
      );
      if (seq !== seqRef.current) return;
      // dot-2473: validator fail-closed thay cast trần.
      const state = r.ok ? noticeCenterState(json) : null;
      // dot-2821: echo danh tính lệch tài khoản đang hiển thị
      // (đổi tài khoản o tab khác/thiếu echo) — không hiện hộp
      // tin phiên mới dưới header cu; reload để server render
      // lai dung tài khoản, guard chong vong lặp trong helper.
      if (state && noticeIdentityMismatch(expectedUserCode, state.user)) {
        if (reloadForNoticeIdentityMismatch()) return;
        setError('Phiên đăng nhập đã thay đổi, vui lòng tải lại trang');
        setRes(null);
      } else if (!state) {
        // dot-2798: sanitize + cắt trần text lỗi BFF như
        // đường realtime, không render nguyên van.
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

  // dot-2821: bfcache khôi phuc trang (back/forward) sau khi
  // đăng xuất/đăng nhập tài khoản khác — xóa hộp tin phiên cu
  // và tải lai theo phiên hiện tại như menu dot-2809.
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

  // dot-3302 premium mobile: điện thoại hiện danh sách thẻ (tiêu đề
  // lớn, nội dung xuống dòng, siêu dữ liệu dạng chip) thay bảng cuộn
  // ngang khó đọc; từ khổ sm giữ bảng đầy đủ cột như cũ. Hai bản
  // cùng dữ liệu thật, bản ẩn bằng display:none nên trình đọc màn
  // hình chỉ đọc một bản theo khổ màn hình. Không đổi API/nghiệp vụ.
  return (
    <div className="mt-5">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-3 text-sm leading-relaxed text-teal-950 shadow-sm">
        <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-teal-600" />
        <span>
          Nguồn: thông báo từ hệ thống gốc · chỉ đọc
          <span data-testid="thong-bao-count" aria-live="polite" className="font-semibold">{countLabel}</span>
        </span>
      </p>

      {loading ? (
        <div role="status" className="mt-5" data-testid="thong-bao-loading">
          <p className="text-[15px] font-medium text-slate-700">Đang tải thông báo…</p>
          <div aria-hidden="true" className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <span key={i} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className="his-skeleton h-5 w-3/5 rounded-md" />
                <span className="his-skeleton h-4 w-4/5 rounded-md" />
                <span className="his-skeleton h-4 w-2/5 rounded-md" />
              </span>
            ))}
          </div>
        </div>
      ) : error ? (
        <div role="alert" className="his-state his-state-error mt-5 text-[15px] leading-relaxed text-red-900" data-testid="thong-bao-error">
          <p className="font-semibold">Không tải được thông báo</p>
          <p className="mt-1">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-3 inline-flex min-h-[48px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl bg-white px-4 py-2 font-semibold text-red-800 shadow-sm ring-1 ring-red-300 hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            Thử lại
          </button>
        </div>
      ) : (
        <>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Nhóm thông báo</h2>
            <span className="his-badge">{groups.length} nhóm</span>
          </div>
          {groups.length === 0 ? (
            <p className="his-state his-state-empty mt-3 text-[15px] leading-relaxed text-slate-700" data-testid="thong-bao-groups-empty">
              Chưa có nhóm thông báo nào được cấu hình cho cơ sở này.
            </p>
          ) : (
            <>
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:hidden" data-testid="thong-bao-groups-cards" aria-label="Nhóm thông báo dạng thẻ">
                {groups.map((g, i) => (
                  <li key={`${g.GroupTag}-${i}`} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="break-words text-base font-bold leading-snug text-slate-900">{cellText(g.GroupName)}</p>
                    <p className="mt-1 break-all font-mono text-[13px] text-teal-800">{cellText(g.GroupTag)}</p>
                    {cellText(g.GroupDesc) !== '—' ? (
                      <p className="mt-2 break-words text-sm leading-relaxed text-slate-600">{cellText(g.GroupDesc)}</p>
                    ) : null}
                    <dl className="mt-3 grid grid-cols-1 gap-2 text-sm">
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-semibold text-slate-500">Tiêu đề mặc định:</dt>
                        <dd className="min-w-0 break-words text-slate-800">{cellText(g.DefaultTitle)}</dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-semibold text-slate-500">Ứng dụng:</dt>
                        <dd className="min-w-0 break-words text-slate-800">{cellText(g.AppId)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="mt-3 hidden overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:block" tabIndex={0} role="region" aria-label="Bảng nhóm thông báo (cuộn ngang)">
                <table className="min-w-full text-left text-sm" data-testid="thong-bao-groups">
                  <caption className="sr-only">Nhóm thông báo</caption>
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Mã nhóm</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tên nhóm (nguyên văn hệ thống)</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Mô tả</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tiêu đề mặc định</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ứng dụng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((g, i) => (
                      <tr key={`${g.GroupTag}-${i}`} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-mono text-slate-900">{cellText(g.GroupTag)}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{cellText(g.GroupName)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(g.GroupDesc)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(g.DefaultTitle)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(g.AppId)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Hộp tin</h2>
            <span className="his-badge">{res?.inboxCount ?? inbox.length} thông báo</span>
          </div>
          {res?.inboxTruncated ? (
            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900" data-testid="thong-bao-inbox-truncated" aria-live="polite">
              Hộp tin có {res.inboxCount} thông báo, chỉ hiển thị {inbox.length} dòng đầu theo
              thứ tự hệ thống trả về.
            </p>
          ) : null}
          {inbox.length === 0 ? (
            <p className="his-state his-state-empty mt-3 text-[15px] leading-relaxed text-slate-700" data-testid="thong-bao-inbox-empty">
              Hộp tin đang trống — chưa có thông báo nào hiển thị cho tài khoản này
              {res?.groupAppIds?.length
                ? ` (các nhóm hiện thuộc ứng dụng ${res.groupAppIds.join(', ')})`
                : ''}
              .
            </p>
          ) : (
            <>
              <ul className="mt-3 grid grid-cols-1 gap-3 sm:hidden" data-testid="thong-bao-inbox-cards" aria-label="Hộp tin thông báo dạng thẻ">
                {inbox.map((n, i) => (
                  <li key={i} className="min-w-0 rounded-2xl border border-slate-200 border-l-4 border-l-teal-600 bg-white p-4 shadow-sm">
                    <p className="break-words text-base font-bold leading-snug text-slate-900">{cellText(n.Title)}</p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{cellText(n.Content)}</p>
                    <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
                      <span className="his-badge">{cellText(n.GroupName)}</span>
                      <span className="his-badge">{cellText(noticeSenderDisplay(n))}</span>
                      <span className="his-badge">{cellText(n.CreateTime, 'CreateTime')}</span>
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-3 hidden overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:block" tabIndex={0} role="region" aria-label="Bảng hộp tin thông báo (cuộn ngang)">
                <table className="min-w-full text-left text-sm" data-testid="thong-bao-inbox">
                  <caption className="sr-only">Hộp tin thông báo</caption>
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Tiêu đề</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Nội dung</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Nhóm</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Người gửi</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inbox.map((n, i) => (
                      <tr key={i} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-medium text-slate-900">{cellText(n.Title)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(n.Content)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(n.GroupName)}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(noticeSenderDisplay(n))}</td>
                        <td className="px-4 py-3 text-slate-600">{cellText(n.CreateTime, 'CreateTime')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
