import { describe, expect, it } from 'vitest';

import {
  buildHubWebSocketUrl,
  MAX_SIGNALR_MESSAGES_PER_CHUNK,
  parseNoticeNegotiateState,
  parseSignalRFrames,
  signalRCloseDecision,
  signalRHandshakeError,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';

/**
 * dot-2669 review123 slice4 (A081/A114/A115/X-16, phan client
 * tu lam duoc, khong deploy HOSP.API). Defect that con lai:
 * - Tran khung/chunk chi dem khung parse thanh cong: flood
 *   khung hong/rong trong 1 chunk (hub khong auth) vuot tran
 *   256, browser van phai quet/parse khong tran.
 * - Text loi hub (handshake/close) render nguyen van: khung
 *   256K chua loi 250K ky tu + bidi/dieu khien gia mao UI.
 * - Sanitize tin nhan thieu U+061C/tag-char an; cat 8000 co
 *   the che doi cap surrogate.
 * - hubUrl chua fragment qua validator roi new WebSocket nem
 *   SyntaxError deterministic ma bi retry 12 lan; token/field
 *   negotiate khong tran do dai.
 */
const RS = '\u001e';

describe('dot-2669 notice realtime hardening', () => {
  it('flood khung hong/rong vuot tran chunk -> overflow', () => {
    const invalid = `x${RS}`.repeat(MAX_SIGNALR_MESSAGES_PER_CHUNK + 50);
    expect(parseSignalRFrames(invalid).overflow).toBe(true);
    const empty = RS.repeat(MAX_SIGNALR_MESSAGES_PER_CHUNK + 50);
    expect(parseSignalRFrames(empty).overflow).toBe(true);
    const ok = `{"type":6}${RS}`.repeat(MAX_SIGNALR_MESSAGES_PER_CHUNK);
    const parsed = parseSignalRFrames(ok);
    expect(parsed.overflow).toBe(false);
    expect(parsed.messages).toHaveLength(MAX_SIGNALR_MESSAGES_PER_CHUNK);
  });

  it('loi hub duoc sanitize + cat tran, khong render bidi/dieu khien', () => {
    const raw = `Loi\u202e gia\u0007 ${'x'.repeat(1000)}`;
    const hs = signalRHandshakeError({ error: raw });
    expect(hs).not.toContain('\u202e');
    expect(hs).not.toContain('\u0007');
    expect((hs ?? '').length).toBeLessThanOrEqual(501);
    const close = signalRCloseDecision({ type: 7, allowReconnect: true, error: raw });
    expect(close?.error).not.toContain('\u202e');
    expect((close?.error ?? '').length).toBeLessThanOrEqual(501);
    // Loi chi gom ky tu an -> thong bao chung, khong trang gia.
    expect(signalRHandshakeError({ error: '\u202e\u200b' })).toBe(
      'Hub thông báo từ chối kết nối',
    );
    expect(
      signalRCloseDecision({ type: 7, allowReconnect: true, error: '\u202e' })?.error,
    ).toBeNull();
  });

  it('tin nhan go ky tu an U+061C/tag-char, cat khong che surrogate', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['Cap\u061ccuu \u{E0041}\u{E0062} ngay'],
    });
    expect(msg?.text).toBe('Capcuu  ngay');
    const long = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: [`${'a'.repeat(7999)}\u{1F600}${'b'.repeat(100)}`],
    });
    expect(long?.text.endsWith('…')).toBe(true);
    // Khong con lone surrogate o cuoi truoc dau …
    const beforeEllipsis = (long?.text ?? '').slice(0, -1);
    const last = beforeEllipsis.charCodeAt(beforeEllipsis.length - 1);
    expect(last < 0xd800 || last > 0xdbff).toBe(true);
  });

  it('negotiate state: fragment/field qua dai fail-closed', () => {
    const base = {
      ok: true,
      hubUrl: 'http://127.0.0.1:5333/signalr',
      connectionToken: 'tok',
      user: '000000',
      orgId: 'org1',
      appId: 'His.NextJS',
    };
    expect(parseNoticeNegotiateState(base)).not.toBeNull();
    expect(parseNoticeNegotiateState({ ...base, hubUrl: `${base.hubUrl}#frag` })).toBeNull();
    expect(
      parseNoticeNegotiateState({ ...base, connectionToken: 't'.repeat(8192) }),
    ).toBeNull();
    expect(parseNoticeNegotiateState({ ...base, user: 'u'.repeat(1024) })).toBeNull();
  });

  it('buildHubWebSocketUrl fragment fail-closed (dot-2703, truoc day bo lang)', () => {
    expect(() =>
      buildHubWebSocketUrl('http://127.0.0.1:5333/signalr#frag', 'tok', {
        user: '000000',
        orgId: 'org1',
        appId: 'His.NextJS',
      }),
    ).toThrow();
    const url = buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'tok', {
      user: '000000',
      orgId: 'org1',
      appId: 'His.NextJS',
    });
    expect(url).not.toContain('#');
    expect(url).toContain('id=tok');
  });
});
