import { describe, expect, it } from 'vitest';

import {
  buildHubWebSocketUrl,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';

/**
 * dot-2743 review135 slice5 (sau hubUrl canonical +
 * negotiate redirect/version dot-2737, khong gui notice
 * that, 0 POST/DB/login): dinh danh khoa hub + field loi
 * negotiate fail-closed.
 *
 * NoticeHub goc (HOSP.API Hubs/NoticeHub.cs) khoa phien
 * theo Key(orgId, usercode) = orgId + ":" + usercode, va
 * NoticeController FindUser(req.orgid, u) dung cung khoa.
 * Truoc day validator identity (dot-2669/2703/2729: trang/
 * ky tu an/fullwidth/phay) khong chan dau ":" ASCII trong
 * user/orgId nen org "a:b" + user "c" va org "a" + user
 * "b:c" trung mot khoa "a:b:c": phien nay nhan thong bao
 * day cho danh tinh kia (lo noi dung giua nguoi dung/co
 * so), UI van bao connected dung danh tinh minh. Nay user/
 * orgId chua ":" bi chan o ca parseNoticeNegotiateState va
 * buildHubWebSocketUrl (duong goi thang). ":" trong hubUrl
 * (scheme/port), connectionToken (opaque) va appId (khong
 * nam trong khoa hub, BFF cap co dinh) giu hop le.
 *
 * Tuong tu parseNegotiateResponse: negotiate thanh cong
 * SignalR Core khong co field error; truoc day {error,
 * connectionToken, availableTransports} van qua — phan hoi
 * loi kem token bi dung noi thang hub nhu thanh cong. Nay
 * co mat error (ke ca rong/null, nhu url/accessToken
 * dot-2737) la fail-closed.
 */

const state = {
  ok: true,
  hubUrl: 'http://127.0.0.1:5333/signalr',
  connectionToken: 'tok-1',
  user: '000000',
  orgId: 'org-top',
  appId: 'newtouch.base.web',
};
const identity = { user: '000000', orgId: 'org-top', appId: 'newtouch.base.web' };
const transports = [
  { transport: 'WebSockets', transferFormats: ['Text', 'Binary'] },
];

describe('dot-2743 user/orgId chua ":" trung khoa hub orgId:usercode', () => {
  it('parseNoticeNegotiateState: ":" trong user/orgId -> null', () => {
    for (const bad of [
      { user: 'b:c' },
      { user: ':000000' },
      { user: '000000:' },
      { orgId: 'a:b' },
      { orgId: ':org-top' },
      { orgId: 'org-top:' },
      // Cap trung khoa that: a:b/c == a/b:c cung "a:b:c".
      { orgId: 'a:b', user: 'c' },
      { orgId: 'a', user: 'b:c' },
    ]) {
      expect(
        parseNoticeNegotiateState({ ...state, ...bad }),
        JSON.stringify(bad),
      ).toBeNull();
    }
  });

  it('buildHubWebSocketUrl: ":" trong user/orgId -> throw', () => {
    for (const bad of [
      { ...identity, user: 'b:c' },
      { ...identity, orgId: 'a:b' },
      { user: 'c', orgId: 'a:b', appId: identity.appId },
      { user: 'b:c', orgId: 'a', appId: identity.appId },
    ]) {
      expect(
        () => buildHubWebSocketUrl(state.hubUrl, 'tok-1', bad),
        JSON.stringify(bad),
      ).toThrow();
    }
  });

  it('identity that + ":" ngoai khoa hub (hubUrl/token/appId) giu hop le', () => {
    expect(parseNoticeNegotiateState(state)).toEqual({
      hubUrl: state.hubUrl,
      connectionToken: 'tok-1',
      user: '000000',
      orgId: 'org-top',
      appId: 'newtouch.base.web',
      // dot-2845: state them hubTicket (dot-2833), staged null.
      hubTicket: null,
    });
    const withColons = {
      ...state,
      connectionToken: 'tok:1',
      appId: 'newtouch:base.web',
    };
    expect(parseNoticeNegotiateState(withColons)?.connectionToken).toBe('tok:1');
    const ws = new URL(
      buildHubWebSocketUrl(state.hubUrl, 'tok:1', {
        ...identity,
        appId: 'newtouch:base.web',
      }),
    );
    expect(ws.searchParams.get('id')).toBe('tok:1');
    expect(ws.searchParams.get('user')).toBe('000000');
    expect(ws.searchParams.get('orgid')).toBe('org-top');
    expect(ws.searchParams.get('appid')).toBe('newtouch:base.web');
  });
});

describe('dot-2743 negotiate kem field error fail-closed', () => {
  const ok = {
    connectionToken: 'tok-1',
    negotiateVersion: 1,
    availableTransports: transports,
  };

  it('error co mat kem token hop le -> throw', () => {
    for (const error of ['hub tu choi', '', null, 0, { message: 'x' }]) {
      expect(
        () => parseNegotiateResponse({ ...ok, error }),
        JSON.stringify(error),
      ).toThrow();
    }
  });

  it('negotiate thanh cong khong error giu hop le', () => {
    expect(parseNegotiateResponse(ok)).toEqual({ connectionToken: 'tok-1' });
    expect(
      parseNegotiateResponse({
        connectionId: 'conn-1',
        connectionToken: 'tok-1',
        negotiateVersion: 1,
        availableTransports: transports,
      }),
    ).toEqual({ connectionToken: 'tok-1' });
  });
});
