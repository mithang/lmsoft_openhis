'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
  isVerifiedNoticeTarget,
  signalRHandshakeFrame,
  signalRPingFrame,
  toNoticeRealtimeMessage,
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
 * (ClientTimeoutInterval mặc định của hub 30 giây), nhận sendToUser/
 * showMessage. Mất kết nối tự nối lại tối đa 12 lần, backoff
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
  // dot-2791: broadcast hub khong auth gia mao duoc -> danh dau.
  verified: boolean;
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
  // dot-2681: moc khung cuoi (watchdog half-open) + bo dem
  // rate-cap khung xuyen chunk, reset moi lan connect.
  const lastFrameRef = useRef(0);
  const frameRateRef = useRef<NoticeFrameRateState | null>(null);
  // dot-2686: huy negotiate fetch dang bay + timer handshake
  // khi connect chong/dispose — BFF/hub treo khong giu
  // "connecting" vo han (watchdog ping chi chay sau handshake).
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
      // dot-2686: negotiate treo -> abort sau tran, catch duoi
      // coi nhu loi mang (status null) va hen noi lai backoff.
      const abort = new AbortController();
      abortRef.current = abort;
      negotiateTimer = setTimeout(() => abort.abort(), NOTICE_NEGOTIATE_TIMEOUT_MS);
      // dot-2816: negotiate chi nhan JSON {} (BFF fail-closed
      // simple-request/body khai identity), identity tu session.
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
      // dot-2816: tran body truoc JSON.parse (spec negotiate nho).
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
            // dot-2681: text loi BFF cung sanitize + cat tran
            // nhu loi hub, khong render nguyen van khong tran.
            sanitizeHubErrorText(record?.error) ??
              'Không kết nối được kênh thông báo thời gian thực',
          ),
          {
            status: r.status,
            // dot-2838: IDENTITY_CONFIG deterministic ->
            // terminal ngay, khong hen noi lai 12 lan.
            terminal: isTerminalNoticeNegotiateKind(record?.kind),
          },
        );
      }
      // dot-2821: negotiate cap danh tinh phien cookie hien
      // tai; lech tai khoan dang hien thi (doi o tab khac) thi
      // khong mo socket nhan tin nguoi moi duoi header cu —
      // reload de server render lai dung tai khoan.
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
          // dot-2833: hub ticket BFF cap rang identity session.
          hubTicket: negotiate.hubTicket,
        }),
      );
      wsRef.current = ws;
      // dot-2686: socket mo nhung hub khong gui khung
      // handshake -> dong sau tran de onclose hen noi lai,
      // khong treo "connecting" (ping/watchdog chua chay).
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
        // la hub lech spec — truoc day bi nuot lang (co the la
        // close/error bi mat), nay terminal nhu overflow.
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
              // dot-2681: watchdog half-open — qua 45s khong
              // khung nao (ping keep-alive server 15s) thi dong
              // de onclose hen noi lai, khong bao connected gia.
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
            // dot-2681: terminal phai set status error + loi
            // chung neu hub khong kem error — truoc day status
            // giu "connected" gia va khong co nut noi lai.
            // allowReconnect=true thi disconnected ngay, onclose
            // hen noi lai theo backoff.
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
          const notice = toNoticeRealtimeMessage(msg);
          if (notice) {
            const id = ++seqRef.current;
            const receivedAt = new Date().toLocaleTimeString('vi-VN');
            setRows((prev) =>
              [
                { id, text: notice.text, receivedAt, verified: isVerifiedNoticeTarget(notice.target) },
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
      // dot-2686: abort do timeout negotiate khong hien text
      // AbortError tieng Anh cua trinh duyet.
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

  // dot-2821: bfcache khoi phuc trang sau khi doi tai khoan —
  // xoa tin realtime phien cu, dong socket cu (connect tu dong)
  // va negotiate lai theo phien hien tai nhu menu dot-2809.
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
    <section className="mt-6" aria-label="Thông báo thời gian thực">
      <h2 className="text-lg font-semibold text-slate-900">Thông báo thời gian thực</h2>
      <p
        className="mt-1 text-sm text-slate-600"
        data-testid="thong-bao-realtime-status"
        role="status"
        aria-live="polite"
      >
        {statusText}
      </p>
      {status === 'exhausted' && !error ? (
        <button
          type="button"
          onClick={() => {
            attemptsRef.current = 0;
            terminalRef.current = false;
            setError(null);
            void connect();
          }}
          className="mt-2 min-h-[44px] rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
        >
          Kết nối lại
        </button>
      ) : null}
      {error ? (
        <div role="alert" className="mt-2 rounded-md bg-red-50 p-3 text-sm text-red-800" data-testid="thong-bao-realtime-error">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              attemptsRef.current = 0;
              terminalRef.current = false;
              void connect();
            }}
            className="mt-2 min-h-[44px] rounded-md bg-white px-3 py-2 font-medium text-red-800 ring-1 ring-red-300 hover:bg-red-100"
          >
            Kết nối lại
          </button>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600" data-testid="thong-bao-realtime-empty">
          Chưa nhận thông báo đẩy nào trong phiên trang này.
        </p>
      ) : (
        <ul
          className="mt-2 divide-y divide-slate-100 rounded-md ring-1 ring-slate-200"
          data-testid="thong-bao-realtime-list"
          aria-live="polite"
          aria-label="Thông báo đẩy vừa nhận"
        >
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 text-sm">
              {/* dot-2596: tin dài không khoảng trắng không tràn ngang mobile. */}
              <span className="min-w-0 break-words text-slate-900">{row.text}</span>
              {row.verified ? null : (
                <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
                  Chưa xác thực nguồn
                </span>
              )}
              <span className="shrink-0 text-xs text-slate-500">{row.receivedAt}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
