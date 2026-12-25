import { describe, expect, it } from 'vitest';

import { noticeCenterState } from '@/lib/notice-center';
import {
  buildHubWebSocketUrl,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';
import { parseNoticeSendBody } from '@/lib/notice-send';

/**
 * dot-2703 review129 slice1 (Notice residual dot-2697 plan,
 * khong gui notice that, 0 POST/DB):
 * - notice-center: inboxCount khong tran (tong gia khong lo),
 *   inboxTruncated sai kieu, GroupTag/SendFrom/AppId chua
 *   khoang trang/ky tu an, field tuy chon chi ky tu an thanh
 *   dong trong gia, lone surrogate qua render hong.
 * - notice-send: message chua ky tu an gia mao trong text that
 *   (ZWSP/soft-hyphen/hangul filler...) phia nhan sanitize lam
 *   lech ack; probe invalid-that sau dedupe/sanitize.
 * - notice-realtime: handshake token/identity trim lang,
 *   buildHubWebSocketUrl giu query la/fragment/credential va
 *   khong tran/whitespace/ky tu an cho token/identity.
 */

function centerPayload() {
  return {
    ok: true,
    groups: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        GroupDesc: null as string | null,
        DefaultTitle: null as string | null,
        AppId: 'MRQC' as string | null,
      },
    ],
    inbox: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        Title: 'Tieu de' as string | null,
        Content: 'Noi dung' as string | null,
        SendFromName: 'Quan tri' as string | null,
        SendFrom: '000000',
        CreateTime: '2026-12-25 10:00:00.123',
      },
    ],
    groupCount: 1,
    inboxCount: 1,
    inboxTruncated: false as unknown,
    groupAppIds: ['MRQC'],
  };
}

describe('dot-2703 notice-center inboxCount tran + truncated kieu', () => {
  it('payload hop le giu nguyen; AppId rong/null van hop le', () => {
    expect(noticeCenterState(centerPayload())).not.toBeNull();
    const blankApp = centerPayload();
    blankApp.groups[0].AppId = '';
    blankApp.groupAppIds = [];
    expect(noticeCenterState(blankApp)).not.toBeNull();
    const nullApp = centerPayload();
    nullApp.groups[0].AppId = null;
    nullApp.groupAppIds = [];
    expect(noticeCenterState(nullApp)).not.toBeNull();
  });

  it('inboxCount vuot tran int32 -> null du truncated dung spec', () => {
    const row = centerPayload().inbox[0];
    const base = {
      ...centerPayload(),
      inbox: Array.from({ length: 500 }, () => ({ ...row })),
      inboxTruncated: true,
    };
    expect(noticeCenterState({ ...base, inboxCount: 900 })).not.toBeNull();
    expect(
      noticeCenterState({ ...base, inboxCount: 2_147_483_647 }),
    ).not.toBeNull();
    for (const huge of [2_147_483_648, Number.MAX_SAFE_INTEGER]) {
      expect(noticeCenterState({ ...base, inboxCount: huge })).toBeNull();
    }
  });

  it('inboxTruncated sai kieu -> null', () => {
    for (const bad of ['yes', 1, null, {}]) {
      const payload = centerPayload();
      payload.inboxTruncated = bad;
      expect(noticeCenterState(payload), JSON.stringify(bad)).toBeNull();
    }
    const noFlag = centerPayload() as Record<string, unknown>;
    delete noFlag.inboxTruncated;
    expect(noticeCenterState(noFlag)).not.toBeNull();
  });
});

describe('dot-2703 notice-center dinh danh + field tuy chon an', () => {
  it('GroupTag/SendFrom chua khoang trang trong/dau-cuoi -> null', () => {
    const cases: Array<(p: ReturnType<typeof centerPayload>) => void> = [
      (p) => {
        p.groups[0].GroupTag = 'ZK Notice01';
      },
      (p) => {
        p.groups[0].GroupTag = ' ZKNotice01 ';
      },
      (p) => {
        p.inbox[0].GroupTag = 'ZK\tNotice01';
      },
      (p) => {
        p.inbox[0].SendFrom = '000 000';
      },
      (p) => {
        p.inbox[0].SendFrom = '000000 ';
      },
    ];
    for (const mutate of cases) {
      const payload = centerPayload();
      mutate(payload);
      expect(noticeCenterState(payload)).toBeNull();
    }
  });

  it('AppId chua ky tu an/khoang trang -> null', () => {
    for (const [appId, groupAppIds] of [
      ['MR\u200bQC', ['MR\u200bQC']],
      ['MR QC', ['MR QC']],
      [' MRQC', ['MRQC']],
      ['\u200b', ['\u200b']],
      ['MR\u202eQC', ['MR\u202eQC']],
    ] as Array<[string, string[]]>) {
      const payload = centerPayload();
      payload.groups[0].AppId = appId;
      payload.groupAppIds = groupAppIds;
      expect(noticeCenterState(payload), JSON.stringify(appId)).toBeNull();
    }
  });

  it('field tuy chon chi ky tu an -> null; ZWJ emoji/xuong dong van hop le', () => {
    const cases: Array<(p: ReturnType<typeof centerPayload>) => void> = [
      (p) => {
        p.inbox[0].Title = '\u200b';
      },
      (p) => {
        p.inbox[0].Content = '\u3164';
      },
      (p) => {
        p.inbox[0].SendFromName = '\ufeff';
      },
      (p) => {
        p.groups[0].GroupDesc = '\u00ad';
      },
      (p) => {
        p.groups[0].DefaultTitle = '\u2060';
      },
    ];
    for (const mutate of cases) {
      const payload = centerPayload();
      mutate(payload);
      expect(noticeCenterState(payload)).toBeNull();
    }
    const ok = centerPayload();
    ok.inbox[0].Title = 'Gia dinh \u{1F468}\u200d\u{1F469}';
    ok.inbox[0].Content = 'dong 1\n\tdong 2';
    expect(noticeCenterState(ok)).not.toBeNull();
  });

  it('lone surrogate o dinh danh/field hien thi -> null', () => {
    const badTag = centerPayload();
    badTag.groups[0].GroupTag = 'ZK\ud800Notice01';
    expect(noticeCenterState(badTag)).toBeNull();
    const badTitle = centerPayload();
    badTitle.inbox[0].Title = 'hi\udc00';
    expect(noticeCenterState(badTitle)).toBeNull();
  });
});

describe('dot-2703 notice-send ky tu an trong text that', () => {
  it('message chua ky tu an gia mao -> invalid du sanitize thanh text hop le', () => {
    for (const message of [
      'hi\u200bthere',
      'hi\u00adthere',
      'hi\u3164there',
      'hi\u2060there',
      'hi\ufeffthere',
      'hi\u034fthere',
      'hi\u115fthere',
      'hi\u180ethere',
      'hi\u202ethere',
    ]) {
      expect(
        parseNoticeSendBody({ user: '000000', message }).ok,
        JSON.stringify(message),
      ).toBe(false);
    }
  });

  it('ZWJ/ZWNJ/variation selector trong text that van hop le', () => {
    for (const message of [
      'Gia dinh \u{1F468}\u200d\u{1F469}',
      'a\u200cb',
      'Yeu thuong \u2764\ufe0f',
    ]) {
      expect(parseNoticeSendBody({ user: '000000', message }).ok).toBe(true);
    }
  });

  it('invalid-that sau dedupe: ma an khong dedupe thanh ma that', () => {
    for (const user of ['000000,000\u200b000', '000000,000 000']) {
      expect(parseNoticeSendBody({ user, message: 'hi' }).ok).toBe(false);
    }
    const ok = parseNoticeSendBody({ user: '000000, 000000', message: 'hi' });
    expect(ok.ok && ok.recipients).toEqual(['000000']);
  });
});

const negotiateState = {
  ok: true,
  hubUrl: 'http://127.0.0.1:5333/signalr',
  connectionToken: 'tok-1',
  user: '000000',
  orgId: 'org-top',
  appId: 'newtouch.base.web',
};
const transports = [
  { transport: 'WebSockets', transferFormats: ['Text', 'Binary'] },
];

describe('dot-2703 notice-realtime handshake khong trim lang', () => {
  it('parseNegotiateResponse: token bao quanh khoang trang -> throw', () => {
    expect(
      parseNegotiateResponse({
        connectionToken: 'tok-1',
        availableTransports: transports,
      }),
    ).toEqual({ connectionToken: 'tok-1' });
    for (const token of [' tok-1', 'tok-1 ', ' tok-1 ']) {
      expect(() =>
        parseNegotiateResponse({
          connectionToken: token,
          availableTransports: transports,
        }),
      ).toThrow();
    }
  });

  it('parseNoticeNegotiateState: trim lang/query la/khoang trang hubUrl -> null', () => {
    expect(parseNoticeNegotiateState(negotiateState)).not.toBeNull();
    for (const bad of [
      { ...negotiateState, user: ' 000000 ' },
      { ...negotiateState, connectionToken: ' tok-1' },
      { ...negotiateState, orgId: 'org-top ' },
      { ...negotiateState, appId: ' newtouch.base.web' },
      { ...negotiateState, hubUrl: ' http://127.0.0.1:5333/signalr' },
      { ...negotiateState, hubUrl: 'http://127.0.0.1:5333/signalr?admin=1' },
      { ...negotiateState, hubUrl: 'http://127.0.0.1:5333/sig\tnalr' },
      { ...negotiateState, hubUrl: 'http://127.0.0.1:5333/signalr\u200b' },
    ]) {
      expect(parseNoticeNegotiateState(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe('dot-2703 buildHubWebSocketUrl fail-closed', () => {
  const identity = { user: '000000', orgId: 'org-top', appId: 'newtouch.base.web' };

  it('hop le: dung 4 query id/user/orgid/appid', () => {
    const url = new URL(
      buildHubWebSocketUrl('http://127.0.0.1:5333/signalr', 'tok-1', identity),
    );
    expect(url.protocol).toBe('ws:');
    expect([...url.searchParams.keys()].sort()).toEqual([
      'appid',
      'id',
      'orgid',
      'user',
    ]);
    expect(url.searchParams.get('id')).toBe('tok-1');
  });

  it('query la/fragment/credential trong hubUrl -> throw', () => {
    for (const hubUrl of [
      'http://127.0.0.1:5333/signalr#frag',
      'http://127.0.0.1:5333/signalr?admin=1',
      'http://127.0.0.1:5333/signalr?id=other',
      'http://user:pass@127.0.0.1:5333/signalr',
      'http://127.0.0.1:5333/sig\tnalr',
      ' http://127.0.0.1:5333/signalr',
    ]) {
      expect(
        () => buildHubWebSocketUrl(hubUrl, 'tok-1', identity),
        hubUrl,
      ).toThrow();
    }
  });

  it('token/identity trim lang/trang trong/ky tu an/vuot tran -> throw', () => {
    const hub = 'http://127.0.0.1:5333/signalr';
    for (const token of [' tok-1', 'tok-1 ', 'to k', 'tok\u200b1', 't'.repeat(4097)]) {
      expect(() => buildHubWebSocketUrl(hub, token, identity)).toThrow();
    }
    for (const badIdentity of [
      { ...identity, user: ' 000000' },
      { ...identity, user: '000 000' },
      { ...identity, orgId: 'org\u200b-top' },
      { ...identity, appId: 'a'.repeat(257) },
    ]) {
      expect(() => buildHubWebSocketUrl(hub, 'tok-1', badIdentity)).toThrow();
    }
  });
});
