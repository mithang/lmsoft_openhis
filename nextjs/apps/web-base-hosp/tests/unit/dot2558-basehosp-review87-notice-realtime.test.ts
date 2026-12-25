import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  NOTICE_MAX_RECONNECT,
  noticeReconnectDecision,
  signalRHandshakeDecision,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';

/**
 * dot-2558 review87 slice1 Notice A081/A114/A115/X-16.
 * Goc: Home/Notice (qs user/orgid, showMessage), Notice/Get
 * broadcast, Notice/SendNoticeToUser Split(',')+FindUser+
 * SendAsync("sendToUser", message) (ban Web chi 1 arg).
 * Residual that con lai sau dot-2405/2459/2473/2474/2514:
 * - HOSP.API SendAsync("sendToUser", req.message, req): req la
 *   NoticeModel : RequestBase nen arg2 chua Token dich vu
 *   svc-nextjs day thang toi browser nguoi nhan (lo token).
 *   Ban Web goc chi gui message -> bo arg2 o API (ghi ro:
 *   cham base-api vi that can, 1 dong, khong doi contract
 *   client Next von chi doc arguments[0]).
 * - NoticeRealtime connect() khong guard in-flight: bam Ket noi
 *   lai / StrictMode remount trong luc negotiate dang bay mo
 *   2 WebSocket song song -> tin trung, ping leak, onclose cua
 *   socket cu len lich reconnect de socket moi.
 * - Het 12 lan reconnect: statusText van "dang thu noi lai"
 *   gia va khong co nut thu cong (nut chi hien khi error).
 * - Khung dau tien truoc handshake response: ping type6 /
 *   invocation type1 tung bi coi la handshake thanh cong
 *   (signalRHandshakeError chi soi field error) -> bao Da ket
 *   noi gia, khung {} that sau do bi nuot.
 * - sendToUser arg2 (object chua token) khong bao gio duoc
 *   render ke ca khi backend cu con gui.
 */

const realtime = readFileSync(
  join(process.cwd(), 'src/components/NoticeRealtime.tsx'),
  'utf8',
);
const apiNotice = readFileSync(
  join(
    process.cwd(),
    '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/NoticeController.cs',
  ),
  'utf8',
);

describe('dot2558 X-16 handshake decision fail-closed', () => {
  it('{} la ok, {error} la error, ping truoc handshake la wait, invocation/close truoc handshake la error', () => {
    expect(signalRHandshakeDecision({})).toEqual({ kind: 'ok' });
    expect(signalRHandshakeDecision({ error: 'tu choi' })).toEqual({
      kind: 'error',
      error: 'tu choi',
    });
    expect(signalRHandshakeDecision({ error: { x: 1 } }).kind).toBe('error');
    expect(signalRHandshakeDecision({ type: 6 })).toEqual({ kind: 'wait' });
    expect(
      signalRHandshakeDecision({ type: 1, target: 'sendToUser', arguments: ['x'] }).kind,
    ).toBe('error');
    expect(signalRHandshakeDecision({ type: 7 }).kind).toBe('error');
    expect(signalRHandshakeDecision({ type: '6' }).kind).toBe('error');
  });
});

describe('dot2558 X-16 reconnect decision trung thuc', () => {
  it('con luot thi retry tang dan, het luot thi exhausted (khong bao dang thu lai gia)', () => {
    expect(NOTICE_MAX_RECONNECT).toBe(12);
    expect(noticeReconnectDecision(0)).toEqual({ kind: 'retry', attempt: 1 });
    expect(noticeReconnectDecision(11)).toEqual({ kind: 'retry', attempt: 12 });
    expect(noticeReconnectDecision(12)).toEqual({ kind: 'exhausted' });
    expect(noticeReconnectDecision(99)).toEqual({ kind: 'exhausted' });
    expect(noticeReconnectDecision(-1)).toEqual({ kind: 'exhausted' });
    expect(noticeReconnectDecision(1.5)).toEqual({ kind: 'exhausted' });
  });
});

describe('dot2558 A115 sendToUser khong render arg2 chua token', () => {
  it('chi arguments[0] thanh text, token trong arg2 khong lo ra', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['Noi dung that', { Token: 'svc-secret-value', user: '000000' }],
    });
    expect(msg).toEqual({ target: 'sendToUser', text: 'Noi dung that' });
    expect(JSON.stringify(msg)).not.toContain('svc-secret-value');
  });

  it('HOSP.API khong con day req (chua Token) qua SignalR, chi message nhu ban Web goc', () => {
    expect(apiNotice).toContain('SendAsync("sendToUser", req.message)');
    expect(apiNotice).not.toContain('SendAsync("sendToUser", req.message, req)');
  });
});

describe('dot2558 A081 NoticeRealtime guard in-flight + exhausted UI', () => {
  it('connect co generation/in-flight guard, socket cu bi dong va handler cu bi bo', () => {
    expect(realtime).toContain('connectGenRef');
    expect(realtime).toContain('signalRHandshakeDecision');
    expect(realtime).toContain('noticeReconnectDecision');
  });

  it('het luot reconnect hien trang thai that + nut ket noi lai, status/list co aria-live', () => {
    expect(realtime).toContain('exhausted');
    expect(realtime).toContain('aria-live="polite"');
    expect(realtime).toContain('role="status"');
  });
});
