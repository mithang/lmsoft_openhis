import { describe, expect, it } from 'vitest';

import {
  buildHubWebSocketUrl,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';

/**
 * dot-2737 review134 slice5 (sau identity isBadKeyText
 * dot-2729, khong gui notice that, 0 POST/DB/login): dinh
 * danh ENDPOINT hub fail-closed. Hub that duy nhat la
 * MapHub<NoticeHub>("/signalr") (HOSP.API Program.cs) va BFF
 * chi cap hubUrl = {HOSP_API_URL}/signalr; negotiate BFF
 * xin negotiateVersion=1 truc tiep, khong redirect. Truoc
 * day validator client chi kiem http(s)/khong credential/
 * query/fragment/fullwidth (dot-2669/2703/2729) nen
 * hubUrl path khac (/admin, /signalr/, /SignalR, //signalr,
 * /%73ignalr, \signalr, /foo/../signalr) van qua: browser
 * mo WebSocket kem connectionToken + user/orgid/appid toi
 * endpoint khong phai NoticeHub — ro identity/token sang
 * dich la, hoac "connected" gia vao hub khac. Tuong tu
 * parseNegotiateResponse bo qua lang dang redirect
 * {url, accessToken} (Azure SignalR) va negotiateVersion
 * khac 1: token cap cho dich/phien khac bi dung noi thang
 * hub local. Nay fail-closed ca hai be mat; prefix path
 * cua HOSP_API_URL (vd /hosp/signalr) va negotiateVersion
 * vang mat (fixture cu) giu hop le.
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

const BAD_HUB_URLS = [
  'http://127.0.0.1:5333/admin', // endpoint khac han
  'http://127.0.0.1:5333/', // goc, khong phai hub
  'http://127.0.0.1:5333', // thieu path hub
  'http://127.0.0.1:5333/signalr/', // trailing slash BFF khong cap
  'http://127.0.0.1:5333/SignalR', // case lech MapHub "/signalr"
  'http://127.0.0.1:5333/SIGNALR',
  'http://127.0.0.1:5333//signalr', // double slash parser giu nguyen
  'http://127.0.0.1:5333/hosp//signalr',
  'http://127.0.0.1:5333/%73ignalr', // %73 = 's' ma hoa
  'http://127.0.0.1:5333/signal%72',
  'http://127.0.0.1:5333/%2e%2e/signalr', // dot-segment ma hoa
  'http://127.0.0.1:5333\\signalr', // backslash parser doi thanh /
  'http://127.0.0.1:5333/foo/../signalr', // dot-segment parser rut gon
  'http://127.0.0.1:5333/./signalr',
  'http://127.0.0.1:5333/signalr/.',
  'http://127.0.0.1:5333/xsignalr', // hau to gan dung khong phai segment
  'http://127.0.0.1:5333/signalrx',
  'https://his.example.vn/hosp/admin',
];

describe('dot-2737 hubUrl phai dung endpoint /signalr BFF cap', () => {
  it('parseNoticeNegotiateState: path khong phai /signalr canonical -> null', () => {
    for (const hubUrl of BAD_HUB_URLS) {
      expect(
        parseNoticeNegotiateState({ ...state, hubUrl }),
        hubUrl,
      ).toBeNull();
    }
  });

  it('buildHubWebSocketUrl: path khong phai /signalr canonical -> throw', () => {
    for (const hubUrl of BAD_HUB_URLS) {
      expect(
        () => buildHubWebSocketUrl(hubUrl, 'tok-1', identity),
        hubUrl,
      ).toThrow();
    }
  });

  it('hub that + prefix HOSP_API_URL giu hop le, identity nguyen van', () => {
    for (const hubUrl of [
      'http://127.0.0.1:5333/signalr',
      'https://his.example.vn/signalr',
      'https://his.example.vn/hosp/signalr',
      'http://localhost:5333/signalr',
    ]) {
      expect(parseNoticeNegotiateState({ ...state, hubUrl })?.hubUrl).toBe(
        hubUrl,
      );
      const ws = new URL(buildHubWebSocketUrl(hubUrl, 'tok-1', identity));
      expect(ws.pathname.endsWith('/signalr')).toBe(true);
      expect(ws.searchParams.get('id')).toBe('tok-1');
      expect(ws.searchParams.get('user')).toBe('000000');
      expect(ws.searchParams.get('orgid')).toBe('org-top');
      expect(ws.searchParams.get('appid')).toBe('newtouch.base.web');
    }
  });
});

describe('dot-2737 negotiate redirect/version lech spec fail-closed', () => {
  const ok = {
    connectionToken: 'tok-1',
    negotiateVersion: 1,
    availableTransports: transports,
  };

  it('redirect {url, accessToken} kem token -> throw, khong noi thang hub local', () => {
    for (const extra of [
      { url: 'https://azure.example.vn/hub', accessToken: 'az-tok' },
      { url: 'https://azure.example.vn/hub' },
      { accessToken: 'az-tok' },
      { url: '' },
      { accessToken: null },
    ]) {
      expect(
        () => parseNegotiateResponse({ ...ok, ...extra }),
        JSON.stringify(extra),
      ).toThrow();
    }
  });

  it('negotiateVersion co mat ma khac 1 -> throw', () => {
    for (const negotiateVersion of [0, 2, '1', null, true]) {
      expect(
        () => parseNegotiateResponse({ ...ok, negotiateVersion }),
        JSON.stringify(negotiateVersion),
      ).toThrow();
    }
  });

  it('negotiate truc tiep v1 / vang version (fixture cu) giu hop le', () => {
    expect(parseNegotiateResponse(ok)).toEqual({ connectionToken: 'tok-1' });
    const noVersion = {
      connectionToken: ok.connectionToken,
      availableTransports: ok.availableTransports,
    };
    expect(parseNegotiateResponse(noVersion)).toEqual({
      connectionToken: 'tok-1',
    });
  });
});
