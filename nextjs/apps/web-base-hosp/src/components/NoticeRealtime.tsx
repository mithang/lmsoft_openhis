'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PremiumKpiStrip,
  PremiumStateIcon,
} from '@/components/premium-he-thong';
import {
  buildHubWebSocketUrl,
  isNoticeRealtimeStale,
  noticeFrameRateDecision,
  noticeReconnectDecision,
  noticeReconnectDelayMs,
  NOTICE_HANDSHAKE_TIMEOUT_MS,
  NOTICE_NEGOTIATE_TIMEOUT_MS,
  parseNoticeNegotiateState,
  parseSignalRFrames,
  sanitizeHubErrorText,
  signalRCloseDecision,
  signalRHandshakeDecision,
  signalRHandshakeFrame,
  signalRPingFrame,
  toVerifiedNoticeRealtimeMessage,
  type NoticeFrameRateState,
} from '@/lib/notice-realtime';
import {
  forbiddenRedirectPath,
  isRetryableNoticeStatus,
  isTerminalNoticeNegotiateKind,
  noticeIdentityMismatch,
  NOTICE_NEGOTIATE_RESPONSE_MAX_LENGTH,
  parseNoticeJsonText,
  reloadForNoticeIdentityMismatch,
} from '@/lib/notice-client';

/**
 * Thông báo thời gian thực qua NoticeHub SignalR Core — dot-2405 D5/X-16.
 * Negotiate qua BFF POST /api/thong-bao (identity từ session), rồi mở
 * WebSocket thẳng tới HOSP.API /signalr với qs user/orgid/appid như
 * Notice.cshtml gốc; handshake JSON protocol, ping 15 giây giữ kết nối
 * (ClientTimeoutInterval mặc định của hub 30 giây), chỉ nhận
 * sendToUser đã xác thực (dot-2845: broadcast showMessage/
 * add* không auth đã tắt ở backend, client bỏ hẳn). Mất kết nối tự nối lại tối đa 12 lần, backoff
 * 2 giây tăng dần trần 30 giây + jitter (dot-2681, tránh mọi
 * terminal cùng hẹn khi hub restart) rồi dừng + nút kết nối
 * lại thủ công — trạng thái hiện trung thực, không
 * giả vờ đã kết nối khi hub lỗi. Tin nhận giữ tối đa 50 dòng gần nhất
 * trong phiên trang (hub không lưu lịch sử, hộp tin đọc ở NoticeCenter).
 */

type Status = 'connecting' | 'connected' | 'disconnected' | 'exhausted' | 'error';

interface RealtimeRow {
  id: number;
  text: string;
  receivedAt: string;
}

const PING_INTERVAL_MS = 15000;

export function NoticeRealtime({ expectedUserCode = '' }: { expectedUserCode?: string }) {
  const [status, setStatus] = useState<Status>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<RealtimeRow[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptsRef = useRef(0);
  const disposedRef = useRef(false);
  // dot-2474: lỗi terminal (401/403 negotiate, hub handshake từ chối)
  // không tự nối lại — onclose không được lên lịch đè trạng thái error.
  const terminalRef = useRef(false);
  const seqRef = useRef(0);
  // dot-2558: generation guard chống connect() chồng nhau
  // (bấm Kết nối lại / remount lúc negotiate đang bay từng mở
  // 2 WebSocket song song -> tin trùng + ping leak). Mỗi lần
  // connect tăng gen; handler của gen cũ bị bỏ, socket cũ đóng.
  const connectGenRef = useRef(0);
  // dot-2681: mốc khung cuối (watchdog half-open) + bộ đếm
  // rate-cap khung xuyên chunk, reset mỗi lần connect.
  const lastFrameRef = useRef(0);
  const frameRateRef = useRef<NoticeFrameRateState | null>(null);
  // dot-2686: hủy negotiate fetch đang bay + timer handshake
  // khi connect chong/dispose — BFF/hub treo không giữ
  // "connecting" vo hạn (watchdog ping chi chay sau handshake).
  const abortRef = useRef<AbortController | null>(null);
  const handshakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(async () => {
    if (disposedRef.current) return;
    const gen = ++connectGenRef.current;
    const stale = () => disposedRef.current || gen !== connectGenRef.current;
    abortRef.current?.abort();
    abortRef.current = null;
    if (handshakeTimerRef.current) clearTimeout(handshakeTimerRef.current);
    handshakeTimerRef.current = null;
    if (wsRef.current) {
      const old = wsRef.current;
      wsRef.current = null;
      old.onmessage = null;
      old.onclose = null;
      old.onerror = null;
      old.close();
    }
    if (pingRef.current) clearInterval(pingRef.current);
    pingRef.current = null;
    // dot-2514: nối thủ công trong lúc hẹn nối lại tự động từng
    // mở 2 WebSocket song song (tin trùng) — hủy hẹn cũ trước.
    if (reconnectRef.current) clearTimeout(reconnectRef.current);
    reconnectRef.current = null;
    setStatus('connecting');
    let negotiateTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      // dot-2686: negotiate treo -> abort sau trần, catch dưới
      // coi như lỗi mang (status null) và hẹn nối lại backoff.
      const abort = new AbortController();
      abortRef.current = abort;
      negotiateTimer = setTimeout(() => abort.abort(), NOTICE_NEGOTIATE_TIMEOUT_MS);
      // dot-2816: negotiate chi nhận JSON {} (BFF fail-closed
      // simple-request/body khai identity), identity từ session.
      const r = await fetch('/api/thong-bao', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
        signal: abort.signal,
      });
      if (stale()) {
        if (negotiateTimer) clearTimeout(negotiateTimer);
        return;
      }
      // dot-2474 (A067): 403 NO_ORGANIZE/NO_USER -> trang /forbidden
      // (dot-2459) thay nối lại vô vọng; 401 terminal ở catch dưới.
      const forbidden = forbiddenRedirectPath(r.status);
      if (forbidden) {
        if (negotiateTimer) clearTimeout(negotiateTimer);
        terminalRef.current = true;
        window.location.assign(forbidden);
        return;
      }
      // dot-2816: trần body trước JSON.parse (spec negotiate nho).
      const json: unknown = parseNoticeJsonText(
        await r.text().catch(() => ''),
        NOTICE_NEGOTIATE_RESPONSE_MAX_LENGTH,
      );
      if (negotiateTimer) clearTimeout(negotiateTimer);
      negotiateTimer = null;
      // dot-2514: validator typed fail-closed thay cast truthy
      // (non-string/trắng/hubUrl lạ từng qua hoặc ném trong retry).
      const negotiate = r.ok ? parseNoticeNegotiateState(json) : null;
      if (!negotiate) {
        const record =
          json && typeof json === 'object' && !Array.isArray(json)
            ? (json as Record<string, unknown>)
            : undefined;
        throw Object.assign(
          new Error(
            // dot-2681: text lỗi BFF cung sanitize + cắt trần
            // như lỗi hub, không render nguyên van không trần.
            sanitizeHubErrorText(record?.error) ??
              'Không kết nối được kênh thông báo thời gian thực',
          ),
          {
            status: r.status,
            // dot-2838: IDENTITY_CONFIG deterministic ->
            // terminal ngay, không hẹn nối lại 12 lần.
            terminal: isTerminalNoticeNegotiateKind(record?.kind),
          },
        );
      }
      // dot-2821: negotiate cap danh tính phiên cookie hiện
      // tại; lệch tài khoản đang hiển thị (đổi o tab khác) thì
      // không mở socket nhận tin người mới dưới header cu —
      // reload để server render lai dung tài khoản.
      if (noticeIdentityMismatch(expectedUserCode, negotiate.user)) {
        terminalRef.current = true;
        if (reloadForNoticeIdentityMismatch()) return;
        setError('Phiên đăng nhập đã thay đổi, vui lòng tải lại trang.');
        setStatus('error');
        return;
      }
      if (stale()) return;
      const ws = new WebSocket(
        buildHubWebSocketUrl(negotiate.hubUrl, negotiate.connectionToken, {
          user: negotiate.user,
          orgId: negotiate.orgId,
          appId: negotiate.appId,
          // dot-2833: hub ticket BFF cap ràng identity session.
          hubTicket: negotiate.hubTicket,
        }),
      );
      wsRef.current = ws;
      // dot-2686: socket mở nhưng hub không gửi khung
      // handshake -> dong sau trần để onclose hẹn nối lại,
      // không treo "connecting" (ping/watchdog chưa chay).
      handshakeTimerRef.current = setTimeout(() => {
        if (stale() || wsRef.current !== ws) return;
        ws.close();
      }, NOTICE_HANDSHAKE_TIMEOUT_MS);
      lastFrameRef.current = Date.now();
      frameRateRef.current = null;
      let buffer = '';
      let handshaken = false;
      ws.onopen = () => {
        lastFrameRef.current = Date.now();
        ws.send(signalRHandshakeFrame());
      };
      ws.onmessage = (event) => {
        if (stale()) return;
        // dot-2681: protocol JSON chi khung text; khung binary
        // là hub lệch spec — trước đây bi nuot lang (có the là
        // close/error bi mất), nay terminal như overflow.
        if (typeof event.data !== 'string') {
          terminalRef.current = true;
          setError('Kênh thông báo thời gian thực trả dữ liệu không hợp lệ.');
          setStatus('error');
          ws.close();
          return;
        }
        lastFrameRef.current = Date.now();
        buffer += event.data;
        const { messages, rest, overflow, examined } = parseSignalRFrames(buffer);
        buffer = rest;
        const rate = noticeFrameRateDecision(
          frameRateRef.current,
          examined,
          lastFrameRef.current,
        );
        frameRateRef.current = rate.state;
        if (overflow || rate.exceeded) {
          // dot-2514: khung/buffer vượt trần — đóng terminal,
          // không phình bộ nhớ và không nối lại vào hub hỏng.
          terminalRef.current = true;
          setError('Kênh thông báo thời gian thực trả dữ liệu không hợp lệ.');
          setStatus('error');
          ws.close();
          return;
        }
        for (const msg of messages) {
          if (!handshaken) {
            // dot-2558: chỉ {} mới là handshake ok; ping chờ tiếp,
            // invocation/close tới sớm là error terminal (trước
            // đây bị coi là đã kết nối giả).
            const decision = signalRHandshakeDecision(msg);
            if (decision.kind === 'wait') continue;
            handshaken = true;
            if (handshakeTimerRef.current) clearTimeout(handshakeTimerRef.current);
            handshakeTimerRef.current = null;
            if (decision.kind === 'error') {
              terminalRef.current = true;
              setError(`Hub thông báo từ chối kết nối: ${decision.error}`);
              setStatus('error');
              ws.close();
              return;
            }
            attemptsRef.current = 0;
            setError(null);
            setStatus('connected');
            pingRef.current = setInterval(() => {
              if (stale() || wsRef.current !== ws) return;
              // dot-2681: watchdog half-open — qua 45s không
              // khung nào (ping keep-alive server 15s) thì dong
              // để onclose hẹn nối lại, không bao connected gia.
              if (isNoticeRealtimeStale(lastFrameRef.current, Date.now())) {
                ws.close();
                return;
              }
              if (ws.readyState === WebSocket.OPEN) ws.send(signalRPingFrame());
            }, PING_INTERVAL_MS);
            continue;
          }
          const close = signalRCloseDecision(msg);
          if (close) {
            // dot-2514: hub đóng chủ động; allowReconnect=false
            // là terminal, không tự nối lại đè quyết định hub.
            // dot-2681: terminal phải set status error + lỗi
            // chung nếu hub không kèm error — trước đây status
            // giữ "connected" gia và không có nút nối lại.
            // allowReconnect=true thì disconnected ngay, onclose
            // hẹn nối lại theo backoff.
            if (!close.allowReconnect) {
              terminalRef.current = true;
              setError(
                close.error ??
                  'Hub thông báo đã đóng kết nối và không cho nối lại tự động.',
              );
              setStatus('error');
            } else {
              if (close.error) setError(close.error);
              setStatus('disconnected');
            }
            ws.close();
            continue;
          }
          const notice = toVerifiedNoticeRealtimeMessage(msg);
          if (notice) {
            const id = ++seqRef.current;
            const receivedAt = new Date().toLocaleTimeString('vi-VN');
            setRows((prev) =>
              [
                { id, text: notice.text, receivedAt },
                ...prev,
              ].slice(0, 50),
            );
          }
        }
      };
      ws.onerror = () => {
        // onclose xử lý nối lại; không set error ở đây để tránh nhấp nháy.
      };
      ws.onclose = () => {
        if (stale()) return;
        if (handshakeTimerRef.current) clearTimeout(handshakeTimerRef.current);
        handshakeTimerRef.current = null;
        if (pingRef.current) clearInterval(pingRef.current);
        pingRef.current = null;
        if (terminalRef.current) return;
        const decision = noticeReconnectDecision(attemptsRef.current);
        if (decision.kind === 'exhausted') {
          // dot-2558: hết lượt thì nói thật + nút thủ công,
          // không hiện "đang thử nối lại" giả nữa.
          setStatus('exhausted');
          return;
        }
        setStatus('disconnected');
        attemptsRef.current = decision.attempt;
        reconnectRef.current = setTimeout(() => void connect(), noticeReconnectDelayMs(decision.attempt));
      };
    } catch (e) {
      if (negotiateTimer) clearTimeout(negotiateTimer);
      if (stale()) return;
      setStatus('error');
      // dot-2686: abort do timeout negotiate không hiện text
      // AbortError tieng Anh của trinh duyet.
      setError(
        e instanceof Error && e.name !== 'AbortError'
          ? e.message
          : 'Không kết nối được kênh thông báo thời gian thực',
      );
      const status = (e as { status?: unknown })?.status;
      if (
        (e as { terminal?: unknown })?.terminal === true ||
        !isRetryableNoticeStatus(typeof status === 'number' ? status : null)
      ) {
        terminalRef.current = true;
        return;
      }
      const decision = noticeReconnectDecision(attemptsRef.current);
      if (decision.kind === 'retry') {
        attemptsRef.current = decision.attempt;
        reconnectRef.current = setTimeout(() => void connect(), noticeReconnectDelayMs(decision.attempt));
      } else {
        setStatus('exhausted');
      }
    }
  }, [expectedUserCode]);

  // dot-2821: bfcache khôi phuc trang sau khi đổi tài khoản —
  // xóa tin realtime phiên cu, dong socket cu (connect tự dong)
  // và negotiate lai theo phiên hiện tại như menu dot-2809.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setRows([]);
      setError(null);
      attemptsRef.current = 0;
      terminalRef.current = false;
      void connect();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [connect]);

  useEffect(() => {
    disposedRef.current = false;
    void connect();
    return () => {
      disposedRef.current = true;
      connectGenRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      if (handshakeTimerRef.current) clearTimeout(handshakeTimerRef.current);
      handshakeTimerRef.current = null;
      if (pingRef.current) clearInterval(pingRef.current);
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [connect]);

  const statusText =
    status === 'connected'
      ? 'Đã kết nối — thông báo đẩy tới tài khoản này sẽ hiện ngay tại đây.'
      : status === 'connecting'
        ? 'Đang kết nối kênh thông báo thời gian thực…'
        : status === 'disconnected'
          ? 'Mất kết nối kênh thông báo, đang thử nối lại…'
          : status === 'exhausted'
            ? 'Đã thử nối lại nhiều lần chưa được. Kiểm tra kết nối rồi bấm Kết nối lại.'
            : 'Chưa kết nối được kênh thông báo thời gian thực.';

  return (
    <section className="his-surface mt-8 border-t-4 border-t-[#0A5C8C]" aria-label="Thông báo thời gian thực">
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F9FC] text-[#073B5C] ring-1 ring-[#E3F0F7]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></svg>
        </span>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Thông báo thời gian thực</h2>
      </div>
      <p
        className="mt-2 text-[15px] leading-relaxed text-slate-700"
        data-testid="thong-bao-realtime-status"
        role="status"
        aria-live="polite"
      >
        {statusText}
      </p>
      {/* dot-3321 premium đợt 5: chỉ số thật của phiên trang này. */}
      <PremiumKpiStrip
        ariaLabel="Chỉ số thông báo thời gian thực trong phiên"
        items={[
          {
            label: 'Đã nhận trong phiên',
            value: rows.length,
            note: 'Thông báo đẩy hiện ngay, không lưu lịch sử',
            icon: 'bell',
          },
          {
            label: 'Trạng thái kênh',
            value:
              status === 'connected'
                ? 'Đã kết nối'
                : status === 'connecting'
                  ? 'Đang kết nối'
                  : status === 'disconnected'
                    ? 'Đang nối lại'
                    : 'Chưa kết nối',
            note: 'Kênh đẩy của phiên đăng nhập hiện tại',
            icon: 'refresh',
          },
        ]}
      />
      {status === 'exhausted' && !error ? (
        <button
          type="button"
          onClick={() => {
            attemptsRef.current = 0;
            terminalRef.current = false;
            setError(null);
            void connect();
          }}
          className="mt-3 inline-flex min-h-[48px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073B5C]"
        >
          Kết nối lại
        </button>
      ) : null}
      {error ? (
        <div role="alert" className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-[15px] leading-relaxed text-red-900" data-testid="thong-bao-realtime-error">
          <div className="flex items-start gap-3">
            <PremiumStateIcon variant="error" />
            <p className="min-w-0 break-words pt-2">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              attemptsRef.current = 0;
              terminalRef.current = false;
              void connect();
            }}
            className="mt-3 inline-flex min-h-[48px] min-w-[44px] touch-manipulation items-center justify-center rounded-xl bg-white px-4 py-2 font-semibold text-red-800 shadow-sm ring-1 ring-red-300 hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            Kết nối lại
          </button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="his-state his-state-empty mt-4 flex items-start gap-3 text-[15px] leading-relaxed text-slate-700" data-testid="thong-bao-realtime-empty">
          <PremiumStateIcon variant="empty" />
          <span className="min-w-0 pt-2">Chưa nhận thông báo đẩy nào trong phiên trang này.</span>
        </p>
      ) : (
        <ul
          className="mt-3 grid grid-cols-1 gap-3"
          data-testid="thong-bao-realtime-list"
          aria-live="polite"
          aria-label="Thông báo đẩy vừa nhận"
        >
          {rows.map((row) => (
            <li key={row.id} className="flex min-h-[44px] min-w-0 flex-col gap-1 rounded-2xl border border-[#E3F0F7] border-l-4 border-l-[#0A5C8C] bg-gradient-to-b from-white to-[#F4F9FC]/50 p-4 shadow-sm transition hover:shadow-md sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3">
              {/* dot-2596: tin dài không khoảng trắng không tràn ngang mobile. */}
              <span className="min-w-0 flex-1 break-words text-[15px] leading-relaxed text-slate-900">{row.text}</span>
              <span className="his-badge shrink-0 self-start">{row.receivedAt}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
