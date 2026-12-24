'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildHubWebSocketUrl,
  parseSignalRFrames,
  signalRHandshakeFrame,
  signalRPingFrame,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';
import { forbiddenRedirectPath, isRetryableNoticeStatus } from '@/lib/notice-client';

/**
 * Thông báo thời gian thực qua NoticeHub SignalR Core — dot-2405 D5/X-16.
 * Negotiate qua BFF POST /api/thong-bao (identity từ session), rồi mở
 * WebSocket thẳng tới HOSP.API /signalr với qs user/orgid/appid như
 * Notice.cshtml gốc; handshake JSON protocol, ping 15 giây giữ kết nối
 * (ClientTimeoutInterval mặc định của hub 30 giây), nhận sendToUser/
 * showMessage. Mất kết nối tự nối lại tối đa 12 lần cách 5 giây rồi
 * dừng + nút kết nối lại thủ công — trạng thái hiện trung thực, không
 * giả vờ đã kết nối khi hub lỗi. Tin nhận giữ tối đa 50 dòng gần nhất
 * trong phiên trang (hub không lưu lịch sử, hộp tin đọc ở NoticeCenter).
 */

type Status = 'connecting' | 'connected' | 'disconnected' | 'error';

interface RealtimeRow {
  id: number;
  text: string;
  receivedAt: string;
}

interface NegotiateResponse {
  ok: boolean;
  error?: string;
  hubUrl?: string;
  connectionToken?: string;
  user?: string;
  orgId?: string;
  appId?: string;
}

const MAX_RECONNECT = 12;
const RECONNECT_DELAY_MS = 5000;
const PING_INTERVAL_MS = 15000;

export function NoticeRealtime() {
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

  const connect = useCallback(async () => {
    if (disposedRef.current) return;
    setStatus('connecting');
    try {
      const r = await fetch('/api/thong-bao', { method: 'POST' });
      // dot-2474 (A067): 403 NO_ORGANIZE/NO_USER -> trang /forbidden
      // (dot-2459) thay nối lại vô vọng; 401 terminal ở catch dưới.
      const forbidden = forbiddenRedirectPath(r.status);
      if (forbidden) {
        terminalRef.current = true;
        window.location.assign(forbidden);
        return;
      }
      const json = (await r.json().catch(() => null)) as NegotiateResponse | null;
      if (
        !json ||
        json.ok !== true ||
        !json.hubUrl ||
        !json.connectionToken ||
        !json.user ||
        !json.orgId ||
        !json.appId
      ) {
        throw Object.assign(
          new Error(
            typeof json?.error === 'string' && json.error.trim()
              ? json.error.trim()
              : 'Không kết nối được kênh thông báo thời gian thực',
          ),
          { status: r.status },
        );
      }
      if (disposedRef.current) return;
      const ws = new WebSocket(
        buildHubWebSocketUrl(json.hubUrl, json.connectionToken, {
          user: json.user,
          orgId: json.orgId,
          appId: json.appId,
        }),
      );
      wsRef.current = ws;
      let buffer = '';
      let handshaken = false;
      ws.onopen = () => {
        ws.send(signalRHandshakeFrame());
      };
      ws.onmessage = (event) => {
        buffer += typeof event.data === 'string' ? event.data : '';
        const { messages, rest } = parseSignalRFrames(buffer);
        buffer = rest;
        for (const msg of messages) {
          if (!handshaken) {
            // Khung đầu tiên là handshake response {} hoặc {error}.
            handshaken = true;
            if (typeof msg.error === 'string' && msg.error) {
              terminalRef.current = true;
              setError(`Hub thông báo từ chối kết nối: ${msg.error}`);
              setStatus('error');
              ws.close();
              return;
            }
            attemptsRef.current = 0;
            setError(null);
            setStatus('connected');
            pingRef.current = setInterval(() => {
              if (ws.readyState === WebSocket.OPEN) ws.send(signalRPingFrame());
            }, PING_INTERVAL_MS);
            continue;
          }
          const notice = toNoticeRealtimeMessage(msg);
          if (notice) {
            const id = ++seqRef.current;
            const receivedAt = new Date().toLocaleTimeString('vi-VN');
            setRows((prev) => [{ id, text: notice.text, receivedAt }, ...prev].slice(0, 50));
          }
        }
      };
      ws.onerror = () => {
        // onclose xử lý nối lại; không set error ở đây để tránh nhấp nháy.
      };
      ws.onclose = () => {
        if (pingRef.current) clearInterval(pingRef.current);
        pingRef.current = null;
        if (disposedRef.current || terminalRef.current) return;
        setStatus('disconnected');
        if (attemptsRef.current < MAX_RECONNECT) {
          attemptsRef.current += 1;
          reconnectRef.current = setTimeout(() => void connect(), RECONNECT_DELAY_MS);
        }
      };
    } catch (e) {
      if (disposedRef.current) return;
      setStatus('error');
      setError(e instanceof Error ? e.message : 'Không kết nối được kênh thông báo thời gian thực');
      const status = (e as { status?: unknown })?.status;
      if (!isRetryableNoticeStatus(typeof status === 'number' ? status : null)) {
        terminalRef.current = true;
        return;
      }
      if (attemptsRef.current < MAX_RECONNECT) {
        attemptsRef.current += 1;
        reconnectRef.current = setTimeout(() => void connect(), RECONNECT_DELAY_MS);
      }
    }
  }, []);

  useEffect(() => {
    disposedRef.current = false;
    void connect();
    return () => {
      disposedRef.current = true;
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
          : 'Chưa kết nối được kênh thông báo thời gian thực.';

  return (
    <section className="mt-6" aria-label="Thông báo thời gian thực">
      <h2 className="text-lg font-semibold text-slate-900">Thông báo thời gian thực</h2>
      <p className="mt-1 text-sm text-slate-600" data-testid="thong-bao-realtime-status">
        {statusText}
      </p>
      {error ? (
        <div className="mt-2 rounded-md bg-red-50 p-3 text-sm text-red-800" data-testid="thong-bao-realtime-error">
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
        <ul className="mt-2 divide-y divide-slate-100 rounded-md ring-1 ring-slate-200" data-testid="thong-bao-realtime-list">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 text-sm">
              <span className="text-slate-900">{row.text}</span>
              <span className="text-xs text-slate-500">{row.receivedAt}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
