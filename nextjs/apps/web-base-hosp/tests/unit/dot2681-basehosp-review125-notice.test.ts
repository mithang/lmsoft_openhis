import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { parseNoticeRecipients } from '@/lib/notice';
import {
  isNoticeRealtimeStale,
  noticeFrameRateDecision,
  noticeReconnectDelayMs,
  NOTICE_REALTIME_STALE_MS,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
  parseSignalRFrames,
  signalRHandshakeError,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';
import { parseNoticeSendBody, parseNoticeSendJsonText } from '@/lib/notice-send';

/**
 * dot-2681 review125 slice3 (A081/A114/A115/X-16, tiep dot-2669,
 * khong probe live/khong gui notice that). Residual con lai:
 * - Reconnect delay co dinh 5s: hub restart -> moi terminal cung
 *   hen 5s (thundering herd), chua exponential backoff + jitter.
 * - Close frame allowReconnect=false (ke ca khong error): status
 *   giu "connected" gia, khong nut ket noi lai thu cong.
 * - Half-open: khong giam sat ping server (AddSignalR mac dinh
 *   keep-alive 15s) nen socket chet nua van bao connected.
 * - Frame-cap chi theo chunk: flood nhieu chunk nho xuyen thoi
 *   gian khong tran tong.
 * - Sanitize thieu C1 U+0080-009F + format an (soft hyphen,
 *   hangul filler, deprecated format, variation selector);
 *   cat loi hub 500 co the che doi cap surrogate.
 * - Gui invalid phai invalid-that sau dedupe (bai hoc r96): ma
 *   nhan/msgid chua ky tu an ("000000\u200b") qua validator,
 *   FindUser khong khop ma ack SUCCESS + recipientCount phantom;
 *   message chi ky tu an/bidi qua roi nguoi nhan sanitize thanh
 *   rong ma van bao da gui. Body BFF khong tran byte truoc parse.
 */
const RS = '\u001e';

describe('dot-2681 notice reconnect backoff + jitter', () => {
  it('delay tang dan theo attempt, co jitter, tran 30s', () => {
    // random=0 -> nua duoi (equal jitter), random=1 -> tran cua bac.
    expect(noticeReconnectDelayMs(1, 0)).toBe(1000);
    expect(noticeReconnectDelayMs(1, 1)).toBe(2000);
    expect(noticeReconnectDelayMs(2, 0)).toBe(2000);
    expect(noticeReconnectDelayMs(3, 1)).toBe(8000);
    expect(noticeReconnectDelayMs(5, 1)).toBe(30000);
    expect(noticeReconnectDelayMs(12, 1)).toBe(30000);
    expect(noticeReconnectDelayMs(12, 0)).toBe(15000);
    // Cung attempt, random khac nhau -> delay khac nhau (spread herd).
    expect(noticeReconnectDelayMs(4, 0.25)).not.toBe(noticeReconnectDelayMs(4, 0.75));
  });

  it('attempt/random sai kieu fail-closed ve tran, khong retry tuc thi', () => {
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(noticeReconnectDelayMs(bad, 0.5)).toBeGreaterThanOrEqual(15000);
    }
    expect(noticeReconnectDelayMs(1, Number.NaN)).toBeGreaterThanOrEqual(1000);
    expect(noticeReconnectDelayMs(1, -5)).toBe(1000);
    expect(noticeReconnectDelayMs(1, 99)).toBe(2000);
  });
});

describe('dot-2681 notice half-open watchdog + frame rate', () => {
  it('stale khi qua 45s khong khung nao (3 ping keep-alive 15s)', () => {
    expect(NOTICE_REALTIME_STALE_MS).toBe(45000);
    expect(isNoticeRealtimeStale(1000, 1000 + 44999)).toBe(false);
    expect(isNoticeRealtimeStale(1000, 1000 + 45001)).toBe(true);
    // Dong ho lui khong dong oan; timestamp hong thi dong de noi lai.
    expect(isNoticeRealtimeStale(5000, 1000)).toBe(false);
    expect(isNoticeRealtimeStale(Number.NaN, 1000)).toBe(true);
  });

  it('rate-cap xuyen chunk: >1024 khung/10s la flood', () => {
    let state = noticeFrameRateDecision(null, 256, 0);
    expect(state.exceeded).toBe(false);
    state = noticeFrameRateDecision(state.state, 256, 1000);
    state = noticeFrameRateDecision(state.state, 256, 2000);
    state = noticeFrameRateDecision(state.state, 256, 3000);
    expect(state.exceeded).toBe(false); // dung 1024
    state = noticeFrameRateDecision(state.state, 1, 4000);
    expect(state.exceeded).toBe(true);
    // Cua so moi sau 10s thi dem lai, khong khoa vinh vien.
    const fresh = noticeFrameRateDecision(state.state, 1, 10001);
    expect(fresh.exceeded).toBe(false);
    // Count sai kieu/am khong lam am bo dem de vuot tran.
    const bad = noticeFrameRateDecision(null, -100, 0);
    expect(noticeFrameRateDecision(bad.state, 1025, 1).exceeded).toBe(true);
  });

  it('parseSignalRFrames bao examined de dem ca khung hong vao rate', () => {
    const parsed = parseSignalRFrames(`x${RS}{"type":6}${RS}${RS}`);
    expect(parsed.examined).toBe(3);
    expect(parsed.messages).toHaveLength(1);
  });
});

describe('dot-2681 notice sanitize residual', () => {
  it('tin nhan go C1/format an/variation selector', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['Cap\u0085cuu\u00ad \u3164\u206a\ufe0fngay\u{e0100}'],
    });
    expect(msg?.text).toBe('Capcuu ngay');
    // Chi ky tu an/C1 -> khong phai tin.
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'sendToUser', arguments: ['\u0085\u3164'] }),
    ).toBeNull();
  });

  it('cat loi hub khong che doi cap surrogate o bien 500', () => {
    const hs = signalRHandshakeError({ error: `${'a'.repeat(499)}\u{1F600}${'b'.repeat(50)}` });
    const beforeEllipsis = (hs ?? '').slice(0, -1);
    const last = beforeEllipsis.charCodeAt(beforeEllipsis.length - 1);
    expect(last < 0xd800 || last > 0xdbff).toBe(true);
  });

  it('negotiate upstream: token qua dai/transports flood fail-closed', () => {
    const ok = {
      connectionToken: 'tok',
      availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
    };
    expect(parseNegotiateResponse(ok).connectionToken).toBe('tok');
    expect(() => parseNegotiateResponse({ ...ok, connectionToken: 't'.repeat(4097) })).toThrow();
    expect(() =>
      parseNegotiateResponse({
        ...ok,
        availableTransports: Array.from({ length: 100 }, () => ok.availableTransports[0]),
      }),
    ).toThrow();
    // Identity/token chua ky tu an: khoa hub orgid|user khong bao
    // gio khop dich gui ma UI bao connected gia.
    const state = {
      ok: true,
      hubUrl: 'http://127.0.0.1:5333/signalr',
      connectionToken: 'tok',
      user: '000000',
      orgId: 'org1',
      appId: 'His.NextJS',
    };
    expect(parseNoticeNegotiateState(state)).not.toBeNull();
    expect(parseNoticeNegotiateState({ ...state, user: '000\u200b000' })).toBeNull();
    expect(parseNoticeNegotiateState({ ...state, connectionToken: 'to k' })).toBeNull();
  });
});

describe('dot-2681 gui invalid-that sau dedupe (khong probe live)', () => {
  it('ma nhan chua ky tu an khong dedupe thanh ma that', () => {
    for (const user of ['000000\u200b', '000000,000000\u200b', '000\ufeff000', '000000\u0085']) {
      expect(parseNoticeSendBody({ user, message: 'hi' }).ok, JSON.stringify(user)).toBe(false);
      expect(parseNoticeRecipients(user), JSON.stringify(user)).toBeNull();
    }
    // Dedupe ma trung that van hop le (giu semantics cu).
    const ok = parseNoticeSendBody({ user: '000000, 000000', message: 'hi' });
    expect(ok.ok && ok.recipients).toEqual(['000000']);
  });

  it('message chi ky tu an / chua bidi-C1 bi chan, ZWJ trong text that van qua', () => {
    for (const message of ['\u200b\u200d', '\u3164', 'hi\u202ethere', 'hi\u0085there', 'hi\u{e0041}']) {
      expect(parseNoticeSendBody({ user: '000000', message }).ok, JSON.stringify(message)).toBe(
        false,
      );
    }
    expect(parseNoticeSendBody({ user: '000000', message: 'Gia dinh \u{1F468}\u200d\u{1F469}' }).ok).toBe(true);
    expect(parseNoticeSendBody({ user: '000000', message: 'hi', msgid: 'm\u200b1' }).ok).toBe(false);
  });

  it('body text vuot tran byte/JSON hong bi chan truoc validator', () => {
    const json = parseNoticeSendJsonText('{"user":"000000","message":"hi"}');
    expect(json.ok && parseNoticeSendBody(json.body).ok).toBe(true);
    expect(parseNoticeSendJsonText('khong phai json').ok).toBe(false);
    expect(parseNoticeSendJsonText('x'.repeat(300_000)).ok).toBe(false);
  });
});

describe('dot-2681 NoticeRealtime wiring', () => {
  const src = readFileSync(
    new URL('../../src/components/NoticeRealtime.tsx', import.meta.url),
    'utf8',
  );

  it('dung backoff+jitter, khong delay co dinh 5s', () => {
    expect(src).toContain('noticeReconnectDelayMs');
    expect(src).not.toContain('RECONNECT_DELAY_MS = 5000');
  });

  it('close terminal set status error + loi chung, khong connected gia', () => {
    expect(src).toContain('Hub thông báo đã đóng kết nối');
    expect(src).toMatch(/allowReconnect[\s\S]{0,400}setStatus\('error'\)/);
  });

  it('watchdog stale + rate-cap + khung binary terminal', () => {
    expect(src).toContain('isNoticeRealtimeStale');
    expect(src).toContain('noticeFrameRateDecision');
    expect(src).toContain('typeof event.data');
  });
});
