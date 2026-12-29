'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
import { PremiumIcon } from '@/components/premium-he-thong';
import { noticeSendSuccessText } from '@/lib/notice-send';
import {
  NOTICE_CLIENT_TIMEOUT_MS,
  NOTICE_SEND_RESPONSE_MAX_LENGTH,
  noticeIdentityMismatch,
  noticeSendAckSender,
  noticeSendFieldError,
  noticeSendErrorText,
  parseNoticeJsonText,
  parseNoticeSendAck,
  reloadForNoticeIdentityMismatch,
} from '@/lib/notice-client';

/**
 * Form gửi thông báo đẩy thật (dot-160) — POST /api/hosp/notice →
 * HOSP.API api/notice/sendNoticeToUser bằng token dịch vụ svc-nextjs.
 * Trường đúng NoticeModel gốc: user (mã người nhận, nhiều người phân tách
 * bằng dấu phẩy) + message. Backend chỉ đẩy SignalR tới phiên đang kết nối,
 * không ghi DB; kết quả hiện nguyên văn phản hồi BFF, không báo thành công giả.
 */
export function NoticeSendForm({ expectedUserCode = '' }: { expectedUserCode?: string }) {
  const [user, setUser] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // dot-2514: guard đồng bộ chống gửi trùng — state busy chưa
  // render kịp khi double-click nên nút disabled chưa chặn được
  // POST thứ hai (thông báo đẩy trùng tới người nhận).
  const busyRef = useRef(false);
  // dot-2821: generation hủy kết qua gửi đang bay khi bfcache
  // khôi phuc trang (phiên có the đã đổi tài khoản).
  const submitGenRef = useRef(0);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  // dot-2623 (review108 X-21): nút gửi không khóa vì ô trống nữa
  // (GOV.UK/NHS) — bấm gửi khi thiếu thì lỗi inline cạnh ô +
  // aria-invalid/describedby + focus ô sai đầu tiên, banner giữ
  // nguyên, validate chặn trước POST nên không gửi thiếu dữ liệu.
  const [fieldError, setFieldError] = useState<{ id: string; message: string } | null>(null);
  // dot-2849 (review152 X-21): nút kích hoạt disabled={busy}/
  // unmount cùng nhánh lỗi/thành công làm focus rơi BODY suốt
  // chu kỳ bất đồng bộ, xong không ai trả — pending {gốc, kề,
  // panel} + armed gate theo chu kỳ thật, chỉ trả khi focus đã
  // rơi BODY (mẫu dot-2752/2811/2823/2828/2840).
  const pendingFocusRef = useRef<{ id: string; fallbackId: string; panelId: string } | null>(null);
  const pendingFocusArmedRef = useRef(false);
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    if (busy) {
      pendingFocusArmedRef.current = true;
      return;
    }
    if (!pendingFocusArmedRef.current) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;
    pendingFocusArmedRef.current = false;
    if (document.activeElement === document.body) {
      const origin = document.getElementById(target.id) as HTMLButtonElement | null;
      const fallback = document.getElementById(target.fallbackId) as
        | HTMLButtonElement
        | HTMLInputElement
        | HTMLSelectElement
        | null;
      if (origin && !origin.disabled) origin.focus();
      else if (fallback && !fallback.disabled) fallback.focus();
      else document.getElementById(target.panelId)?.focus();
    }
  }, [busy]);

  // dot-2821: bfcache khôi phuc trang sau khi đổi tài khoản —
  // xóa bản nháp/kết qua của phiên cu, không gửi nham nội dung
  // người trước soan dưới danh tính phiên mới.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      submitGenRef.current += 1;
      // dot-2849: bfcache khôi phục phiên khác — xóa pending
      // để không trả focus của chu kỳ gửi cũ.
      pendingFocusRef.current = null;
      pendingFocusArmedRef.current = false;
      busyRef.current = false;
      setBusy(false);
      setUser('');
      setMessage('');
      setResult(null);
      setFieldError(null);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  function failField(id: string, message: string) {
    setResult({ ok: false, text: message });
    setFieldError({ id, message });
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function clearFieldError(id: string) {
    setFieldError((prev) => (prev?.id === id ? null : prev));
  }

  async function submit() {
    if (busyRef.current) return;
    // dot-2826: validate guong spec BFF trước POST — mã/message
    // chac chắn 400 thì lỗi inline dung o + focus, 0 POST.
    const invalid = noticeSendFieldError(user, message);
    if (invalid) {
      failField(
        invalid.field === 'recipients' ? 'notice-recipients' : 'notice-message',
        invalid.message,
      );
      return;
    }
    setFieldError(null);
    // dot-2849: pending sau validate — lỗi validate giữ focus
    // ô sai đầu tiên, không ghi pending.
    pendingFocusRef.current = { id: 'notice-send-btn', fallbackId: 'notice-recipients', panelId: 'notice-send-panel' };
    const gen = ++submitGenRef.current;
    busyRef.current = true;
    setBusy(true);
    setResult(null);
    // dot-2816: timeout như negotiate dot-2686 — BFF/upstream
    // treo từng giữ busy vo hạn, nút gửi khoa mai. Qua trần thì
    // chưa ro kết qua (server có the đã đẩy), bao kiểm tra
    // trước khi gửi lai để không trung thông bao.
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), NOTICE_CLIENT_TIMEOUT_MS);
    try {
      const r = await fetch('/api/hosp/notice', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ user: user.trim(), message: message.trim() }),
        signal: abort.signal,
      });
      const json = parseNoticeJsonText(
        await r.text().catch(() => ''),
        NOTICE_SEND_RESPONSE_MAX_LENGTH,
      ) as { ok?: boolean } | null;
      // dot-2479 hợp nhất dot-2473 + dot-2474 (A081/A115) thành MỘT
      // luật ack: chỉ báo thành công khi ack BFF đúng spec
      // {ok:true,data:{recipientCount}} theo cả hai kiểm tra —
      // parseNoticeSendAck (count nguyên >= 1) và
      // noticeSendSuccessText(json) (thêm trần 500 mã đã dedupe của
      // dot-2459, text theo đúng số mã đó + caveat chỉ phiên đang
      // kết nối mới nhận, mã không tồn tại/chưa đăng nhập không
      // nhận được; gốc SUCCESS cả khi người nhận ngoại tuyến,
      // không lưu hộp tin nên không echo mã như đã giao tận tay).
      // Ack lệch bất kỳ kiểm tra nào -> nhánh ack không hợp lệ bên
      // dưới, không báo thành công giả.
      if (gen !== submitGenRef.current) return;
      const recipientCount = r.ok ? parseNoticeSendAck(json) : null;
      const successText = r.ok ? noticeSendSuccessText(json) : null;
      // dot-2821: ack echo sender lệch tài khoản đang hiển thị
      // (đổi tài khoản o tab khác lúc đang gửi) — không bao
      // thanh công gán cho tài khoản cu; tin có the đã đẩy nên
      // nói trung thực + reload để render dung tài khoản.
      if (
        recipientCount !== null &&
        noticeIdentityMismatch(expectedUserCode, noticeSendAckSender(json))
      ) {
        if (!reloadForNoticeIdentityMismatch()) {
          setResult({
            ok: false,
            text: 'Phiên đăng nhập đã thay đổi trong lúc gửi, thông báo có thể đã được đẩy. Vui lòng tải lại trang trước khi gửi lại.',
          });
        }
      } else if (recipientCount !== null && successText) {
        setResult({ ok: true, text: successText });
        setMessage('');
      } else if (r.ok && json?.ok === true) {
        setResult({ ok: false, text: 'Phản hồi xác nhận gửi thông báo không hợp lệ, vui lòng kiểm tra lại trước khi gửi lại.' });
      } else {
        // dot-2816: sanitize + cắt trần text lỗi như đường
        // realtime/center, không render nguyên van detail/error.
        setResult({ ok: false, text: noticeSendErrorText(json, r.status) });
      }
    } catch (e) {
      if (gen !== submitGenRef.current) return;
      setResult({
        ok: false,
        text:
          e instanceof Error && e.name === 'AbortError'
            ? 'Chưa rõ kết quả gửi do quá thời gian chờ, vui lòng kiểm tra lại trước khi gửi lại.'
            : friendlyErrorMessage(e, 'Gửi thất bại'),
      });
    } finally {
      clearTimeout(timer);
      if (gen === submitGenRef.current) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <section
      id="notice-send-panel"
      tabIndex={-1}
      aria-busy={busy}
      aria-label="Gửi thông báo"
      className="his-form-card his-surface mt-8"
    >
      {/* dot-3315 premium đợt 4: đầu thẻ kính + chip phạm vi thật;
          logic, handler và mọi id/aria giữ nguyên. */}
      <div className="rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-[#F4F9FC] via-white to-[#F4F9FC]/70 p-4 shadow-sm ring-1 ring-[#F4F9FC] sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-white shadow-md shadow-[#062F49]/20 ring-1 ring-[#C7DFEE]"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg></span>
          <div className="min-w-0">
            <h2 className="his-form-section-title text-xl font-extrabold tracking-tight text-slate-900">Gửi thông báo</h2>
            <p className="his-form-section-note mt-2 text-[15px] leading-relaxed text-slate-700">
              Gửi thật qua API gốc (mã truy cập dịch vụ).
              Thông báo đẩy tới phiên đang kết nối của người nhận, không lưu hộp tin.
            </p>
          </div>
        </div>
        <ul aria-label="Phạm vi gửi thông báo" className="mt-4 flex flex-wrap gap-2">
          {['Đẩy theo thời gian thực', 'Không lưu hộp tin', 'Tối đa 500 mã người nhận'].map((chip) => (
            <li key={chip} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-sm font-semibold text-[#062F49] shadow-sm ring-1 ring-[#C7DFEE]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#0A5C8C]" />
              {chip}
            </li>
          ))}
        </ul>
      </div>
      <div className="his-form-grid mt-4">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-sm transition focus-within:border-[#9CC6DE] focus-within:shadow-md focus-within:ring-1 focus-within:ring-[#C7DFEE] sm:p-5">
          <p aria-hidden="true" className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-xs font-extrabold text-white shadow-sm">1</span>Người nhận</p>
        <label htmlFor="notice-recipients" className="his-field">
          Người nhận (mã)
          <input
            id="notice-recipients"
            // dot-2826: khoa bản nháp khi đang gửi — sửa giữa
            // chung rồi thanh công xóa message mới soan.
            disabled={busy}
            required
            aria-required="true"
            aria-invalid={fieldError?.id === 'notice-recipients'}
            value={user}
            onChange={(e) => {
              setUser(e.target.value);
              clearFieldError('notice-recipients');
            }}
            placeholder="Mã người dùng nhận"
            aria-describedby={`notice-recipients-hint${fieldError?.id === 'notice-recipients' ? ' notice-recipients-error' : ''}`}
            className="his-input mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base shadow-sm focus:border-[#0A4D73] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]"
          />
          {/* dot-2596: hint ghi rõ dedupe (disclosure r96) + input 44px touch target. */}
          <span id="notice-recipients-hint" className="his-hint">
            Nhiều mã phân tách bằng dấu phẩy, tối đa 500 mã; mã trùng được gộp thành một.
          </span>
          {fieldError?.id === 'notice-recipients' ? (
            <span id="notice-recipients-error" className="his-field-error">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        </div>
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/80 p-4 shadow-sm transition focus-within:border-[#9CC6DE] focus-within:shadow-md focus-within:ring-1 focus-within:ring-[#C7DFEE] sm:p-5">
          <p aria-hidden="true" className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#0A5C8C] to-[#062F49] text-xs font-extrabold text-white shadow-sm">2</span>Nội dung</p>
        <label htmlFor="notice-message" className="his-field">
          Nội dung thông báo
          <textarea
            id="notice-message"
            disabled={busy}
            required
            aria-required="true"
            aria-invalid={fieldError?.id === 'notice-message'}
            rows={5}
            maxLength={8000}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearFieldError('notice-message');
            }}
            placeholder="Nội dung thông báo"
            aria-describedby={`notice-message-count${fieldError?.id === 'notice-message' ? ' notice-message-error' : ''}`}
            className="his-input mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 px-3 py-2 text-base shadow-sm focus:border-[#0A4D73] focus:outline-none focus:ring-2 focus:ring-[#0A5C8C]"
          />
          <span id="notice-message-count" aria-live="polite" className="his-hint">
            {message.length}/8000 ký tự
          </span>
          {fieldError?.id === 'notice-message' ? (
            <span id="notice-message-error" className="his-field-error">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        </div>
      </div>
      {/* dot-3321 premium đợt 5: tóm tắt trực quan trước khi gửi,
          đếm thật từ nội dung đang nhập (mã trùng gộp một như gợi
          ý ô người nhận); aria-hidden vì số ký tự và gợi ý đã có
          vùng aria-live riêng, tránh đọc trùng. */}
      <div
        aria-hidden="true"
        className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-[#E3F0F7] bg-gradient-to-br from-[#F4F9FC]/80 via-white to-[#F4F9FC]/60 p-4 shadow-sm sm:grid-cols-4"
      >
        {[
          {
            label: 'Người nhận',
            value: new Set(
              user
                .split(',')
                .map((code) => code.trim())
                .filter(Boolean),
            ).size,
            note: 'Mã phân biệt, tối đa 500',
          },
          {
            label: 'Ký tự nội dung',
            value: message.length,
            note: 'Trên tối đa 8000 ký tự',
          },
          {
            label: 'Ký tự còn lại',
            value: 8000 - message.length,
            note: 'Trước khi chạm giới hạn',
          },
          {
            label: 'Cách gửi',
            value: 'Đẩy ngay',
            note: 'Không lưu hộp tin',
          },
        ].map((item) => (
          <div key={item.label} className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#073B5C]">
              {item.label}
            </p>
            <p className="mt-1 break-words text-2xl font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
              {item.value}
            </p>
            <p className="mt-1.5 text-[13px] leading-snug text-slate-600">{item.note}</p>
          </div>
        ))}
        <div className="col-span-2 h-2 overflow-hidden rounded-full bg-[#E3F0F7] sm:col-span-4">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0A4D73] via-[#1283C3] to-[#5FA8CF] transition-all duration-300"
            style={{ width: `${Math.min(100, (message.length / 8000) * 100)}%` }}
          />
        </div>
      </div>
      <button
        id="notice-send-btn"
        type="button"
        aria-controls="notice-send-panel"
        disabled={busy}
        onClick={submit}
        className="his-btn-primary mt-4 inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center rounded-xl bg-[#0A4D73] px-5 py-2 text-[15px] font-semibold text-white shadow-sm hover:bg-[#073B5C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C] disabled:opacity-50 sm:w-auto"
      >
        <span aria-hidden="true" className={busy ? 'mr-2 motion-safe:animate-spin' : 'mr-2'}>
          <PremiumIcon name={busy ? 'refresh' : 'send'} className="h-5 w-5" />
        </span>
        {busy ? 'Đang gửi…' : 'Gửi tin nhắn'}
      </button>
      {result ? (
        <p
          role={result.ok ? 'status' : 'alert'}
          aria-live="polite"
          className={`mt-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed shadow-sm ${result.ok ? 'border-[#9CC6DE] bg-[#F4F9FC] text-[#062F49]' : 'border-red-300 bg-red-50 text-red-900'}`}
        >
          <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${result.ok ? 'bg-[#0A4D73]' : 'bg-red-700'}`}>
            {result.ok ? (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>) : (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>)}
          </span>
          <span className="min-w-0 break-words">{result.text}</span>
        </p>
      ) : null}
    </section>
  );
}
