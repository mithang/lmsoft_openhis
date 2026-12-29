'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useRef, useState } from 'react';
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
  // dot-2821: generation huy ket qua gui dang bay khi bfcache
  // khoi phuc trang (phien co the da doi tai khoan).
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

  // dot-2821: bfcache khoi phuc trang sau khi doi tai khoan —
  // xoa ban nhap/ket qua cua phien cu, khong gui nham noi dung
  // nguoi trước soan duoi danh tinh phien moi.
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
    // dot-2826: validate guong spec BFF trước POST — ma/message
    // chac chan 400 thi loi inline dung o + focus, 0 POST.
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
    // dot-2816: timeout nhu negotiate dot-2686 — BFF/upstream
    // treo tung giu busy vo han, nut gui khoa mai. Qua tran thi
    // chua ro ket qua (server co the da đẩy), bao kiem tra
    // trước khi gui lai de khong trung thong bao.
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
      // dot-2821: ack echo sender lệch tai khoan dang hien thi
      // (doi tai khoan o tab khác luc dang gui) — khong bao
      // thanh cong gan cho tai khoan cu; tin co the da đẩy nen
      // noi trung thuc + reload de render dung tai khoan.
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
        // dot-2816: sanitize + cat tran text loi nhu duong
        // realtime/center, khong render nguyên van detail/error.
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
      className="mt-6 rounded-md border border-slate-200 bg-white p-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">Gửi thông báo</h2>
      <p className="mt-1 text-sm text-slate-600">
        Gửi thật qua API gốc (mã truy cập dịch vụ).
        Thông báo đẩy tới phiên đang kết nối của người nhận, không lưu hộp tin.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label htmlFor="notice-recipients" className="text-sm text-slate-700">
          Người nhận (mã)
          <input
            id="notice-recipients"
            // dot-2826: khoa ban nhap khi dang gui — sua giua
            // chung roi thanh cong xoa message moi soan.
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
            className="mt-1 min-h-[44px] w-full rounded border border-slate-300 px-2 py-1.5"
          />
          {/* dot-2596: hint ghi rõ dedupe (disclosure r96) + input 44px touch target. */}
          <span id="notice-recipients-hint" className="mt-1 block text-xs text-slate-500">
            Nhiều mã phân tách bằng dấu phẩy, tối đa 500 mã; mã trùng được gộp thành một.
          </span>
          {fieldError?.id === 'notice-recipients' ? (
            <span id="notice-recipients-error" className="mt-1 block text-sm text-red-700">
              {fieldError.message}
            </span>
          ) : null}
        </label>
        <label htmlFor="notice-message" className="text-sm text-slate-700">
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
            className="mt-1 min-h-[44px] w-full rounded border border-slate-300 px-2 py-1.5"
          />
          <span id="notice-message-count" aria-live="polite" className="mt-1 block text-xs text-slate-500">
            {message.length}/8000 ký tự
          </span>
          {fieldError?.id === 'notice-message' ? (
            <span id="notice-message-error" className="mt-1 block text-sm text-red-700">
              {fieldError.message}
            </span>
          ) : null}
        </label>
      </div>
      <button
        id="notice-send-btn"
        type="button"
        aria-controls="notice-send-panel"
        disabled={busy}
        onClick={submit}
        className="mt-3 min-h-[44px] rounded bg-teal-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? 'Đang gửi…' : 'Gửi tin nhắn'}
      </button>
      {result ? (
        <p
          role={result.ok ? 'status' : 'alert'}
          aria-live="polite"
          className={`mt-3 rounded-md border px-3 py-2 text-sm ${result.ok ? 'border-teal-300 bg-teal-50 text-teal-900' : 'border-red-300 bg-red-50 text-red-900'}`}
        >
          {result.text}
        </p>
      ) : null}
    </section>
  );
}
