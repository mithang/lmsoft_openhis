import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

import { noticeCenterState } from '@/lib/notice-center';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';
import {
  signalRHandshakeDecision,
  stripInvisibleNoticeChars,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';
import { parseNoticeSendBody } from '@/lib/notice-send';

/**
 * dot-2686 review126 slice2 (Notice client/validator residual,
 * tiep dot-2681; khong hub deploy, khong gui notice that):
 * - Negotiate fetch + handshake WebSocket khong timeout: BFF/hub
 *   treo giu status "connecting" vo han, watchdog ping chi chay
 *   sau handshake nen khong cuu duoc.
 * - Handshake frame la ({target} khong type, {foo}, ping kem
 *   field la) tung duoc coi la {} thanh cong -> connected gia.
 * - Lone surrogate (JSON "\ud800") qua validator gui, phia nhan
 *   sanitize giu nguyen render hong; ack upstream so nguyen van
 *   co the lech sau khi .NET thay the ky tu.
 * - showMessage/addNewMessage: nick/name/body chi ky tu an tao
 *   dong gia "nick:  (time)" / ": message" sau sanitize.
 * - notice-center client: CreateTime rac/offset sai, field hien
 *   thi chua bidi/dieu khien hoac dai khong tran, dinh danh chi
 *   ky tu an deu qua render (server schema da chat CreateTime
 *   tu dot-2514 nhung client khong doi chieu, reqStr server
 *   cung nhan dinh danh an/bidi).
 * - reqDateTime server: offset +99:99 qua, nam <100 bi Date.UTC
 *   map thanh 19xx nen 0001-01-01 (DateTime min .NET) bi 502 oan.
 * - Route POST nhan body JSON voi content-type text/plain
 *   (simple request) du form luon gui application/json.
 */
const mocks = vi.hoisted(() => ({
  sendNoticeToUser: vi.fn(async () => undefined),
}));

vi.mock('@/lib/session-adopt', () => ({
  getOrAdoptSession: vi.fn(async () => ({
    operator: { userCode: '000000', topOrganizeId: 'org-1', organizeId: 'org-1' },
  })),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: Response) => res,
}));

vi.mock('@/lib/hosp-api', () => ({
  sendNoticeToUser: mocks.sendNoticeToUser,
}));

const component = () =>
  readFileSync(join(process.cwd(), 'src/components/NoticeRealtime.tsx'), 'utf8');

describe('dot-2686 negotiate/handshake timeout', () => {
  it('component co AbortController timeout negotiate + handshake timer, huy khi dispose/connect moi', () => {
    const src = component();
    expect(src).toContain('NOTICE_NEGOTIATE_TIMEOUT_MS');
    expect(src).toContain('NOTICE_HANDSHAKE_TIMEOUT_MS');
    expect(src).toContain('new AbortController()');
    expect(src).toContain('signal: abort.signal');
    expect(src).toContain('handshakeTimerRef');
    // Huy fetch + timer o duong dispose va khi connect chong.
    expect(src).toContain('abortRef.current?.abort()');
    expect(src).toContain('clearTimeout(handshakeTimerRef.current)');
  });
});

describe('dot-2686 handshake frame strict', () => {
  it('chi {} ok, {error} error, {type:6} wait; field la -> error', () => {
    expect(signalRHandshakeDecision({})).toEqual({ kind: 'ok' });
    expect(signalRHandshakeDecision({ type: 6 })).toEqual({ kind: 'wait' });
    expect(signalRHandshakeDecision({ error: 'tu choi' }).kind).toBe('error');
    for (const bad of [
      { target: 'sendToUser', arguments: ['hi'] },
      { foo: 1 },
      { type: 6, target: 'sendToUser' },
      { type: undefined, target: 'sendToUser' },
    ]) {
      expect(signalRHandshakeDecision(bad).kind, JSON.stringify(bad)).toBe('error');
    }
  });
});

describe('dot-2686 lone surrogate', () => {
  it('strip go lone surrogate, giu cap emoji hop le', () => {
    expect(stripInvisibleNoticeChars('a\ud800b\udc00c')).toBe('abc');
    expect(stripInvisibleNoticeChars('a\u{1f600}b')).toBe('a\u{1f600}b');
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'sendToUser', arguments: ['\ud800'] }),
    ).toBeNull();
  });

  it('validator gui chan lone surrogate o ma nhan/message/msgid', () => {
    for (const body of [
      { user: '000000\ud800', message: 'hi' },
      { user: '000000', message: 'hi\udc00' },
      { user: '000000', message: 'hi', msgid: 'm\ud800' },
    ]) {
      expect(parseNoticeSendBody(body).ok, JSON.stringify(body)).toBe(false);
    }
    expect(
      parseNoticeSendBody({ user: '000000', message: 'hi \u{1f600}' }).ok,
    ).toBe(true);
  });
});

describe('dot-2686 compose tin nhan khong dong gia tu phan an', () => {
  it('showMessage body an -> null; nick/at an bi bo khoi text', () => {
    expect(
      toNoticeRealtimeMessage({
        type: 1,
        target: 'showMessage',
        arguments: ['nick,\u200b,2026-12-26'],
      }),
    ).toBeNull();
    expect(
      toNoticeRealtimeMessage({
        type: 1,
        target: 'showMessage',
        arguments: ['\u200b,noi dung,\u200b'],
      })?.text,
    ).toBe('noi dung');
  });

  it('addNewMessage message an -> null; name an bi bo', () => {
    expect(
      toNoticeRealtimeMessage({
        type: 1,
        target: 'addNewMessageToPage',
        arguments: ['ten', '\u200b'],
      }),
    ).toBeNull();
    expect(
      toNoticeRealtimeMessage({
        type: 1,
        target: 'broadcastMessage',
        arguments: ['\u200b', 'noi dung'],
      })?.text,
    ).toBe('noi dung');
  });
});

const groupRow = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom 1',
  GroupDesc: null,
  GroupYwlx: 1,
  NoticeRange: 1,
  DefaultTitle: null,
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2026-12-25 10:00:00',
  zt: '1',
};
const itemRow = {
  Id: null,
  NoticeId: null,
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom 1',
  Title: 'Tieu de',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: 'Quan tri',
  Recipient: '0376',
  RecipientName: null,
  NoticeStu: 0,
  AppId: 'MRQC',
  AppName: null,
  CreateTime: '2026-12-25 10:00:00.123',
  zt: '1',
};

describe('dot-2686 schema server dinh danh + CreateTime', () => {
  it('reqStr chan dinh danh chua ky tu an/bidi/dieu khien', () => {
    expect(NoticeGroupSchema.safeParse(groupRow).success).toBe(true);
    for (const bad of [
      { ...groupRow, GroupTag: 'ZK\u200bNotice01' },
      { ...groupRow, GroupName: '\u200b' },
      { ...groupRow, OrganizeId: 'org\u202e-1' },
    ]) {
      expect(NoticeGroupSchema.safeParse(bad).success).toBe(false);
    }
    expect(
      NoticeItemSchema.safeParse({ ...itemRow, SendFrom: '000\u0007000' }).success,
    ).toBe(false);
  });

  it('CreateTime offset phai hop le, nam 0001 khong bi 502 oan', () => {
    expect(
      NoticeGroupSchema.safeParse({ ...groupRow, CreateTime: '0001-01-01 00:00:00' })
        .success,
    ).toBe(true);
    expect(
      NoticeGroupSchema.safeParse({
        ...groupRow,
        CreateTime: '2026-12-25T10:00:00+07:00',
      }).success,
    ).toBe(true);
    for (const bad of [
      '2026-12-25T10:00:00+99:99',
      '2026-12-25T10:00:00+24:00',
      '2026-12-25T10:00:00+07:60',
      '0000-01-01 00:00:00',
    ]) {
      expect(
        NoticeGroupSchema.safeParse({ ...groupRow, CreateTime: bad }).success,
        bad,
      ).toBe(false);
    }
  });
});

function centerPayload() {
  return {
    ok: true,
    groups: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        GroupDesc: null,
        DefaultTitle: null,
        AppId: 'MRQC',
      },
    ],
    inbox: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom 1',
        Title: 'Tieu de',
        Content: 'Noi dung',
        SendFromName: 'Quan tri',
        SendFrom: '000000',
        CreateTime: '2026-12-25 10:00:00.123',
      },
    ],
    groupCount: 1,
    inboxCount: 1,
    groupAppIds: ['MRQC'],
  };
}

describe('dot-2686 notice-center client validator', () => {
  it('payload hop le giu nguyen', () => {
    expect(noticeCenterState(centerPayload())).not.toBeNull();
  });

  it('CreateTime rac/ngay khong that/offset sai -> null', () => {
    for (const bad of [
      'hom qua',
      '2026-02-30 10:00:00',
      '2026-12-25 25:00:00',
      '2026-12-25T10:00:00+99:99',
    ]) {
      const payload = centerPayload();
      payload.inbox[0].CreateTime = bad;
      expect(noticeCenterState(payload), bad).toBeNull();
    }
  });

  it('field hien thi bidi/dieu khien, dinh danh an, vuot tran do dai -> null', () => {
    const cases: Array<(p: ReturnType<typeof centerPayload>) => void> = [
      (p) => {
        p.inbox[0].Content = 'noi dung \u202e dao chieu';
      },
      (p) => {
        p.inbox[0].Title = 'tieu\u0007de';
      },
      (p) => {
        p.groups[0].GroupTag = '\u200b';
      },
      (p) => {
        p.inbox[0].SendFrom = '000\u200b000';
      },
      (p) => {
        p.inbox[0].Content = 'x'.repeat(20_001);
      },
      (p) => {
        p.groups[0].GroupName = 'x'.repeat(2_001);
      },
    ];
    for (const mutate of cases) {
      const payload = centerPayload();
      mutate(payload);
      expect(noticeCenterState(payload)).toBeNull();
    }
    // Content dai vua phai + xuong dong/tab van hop le.
    const ok = centerPayload();
    ok.inbox[0].Content = `dong 1\n\tdong 2 ${'x'.repeat(8_000)}`;
    expect(noticeCenterState(ok)).not.toBeNull();
  });
});

describe('dot-2686 route POST content-type', () => {
  it('text/plain -> 415 khong goi upstream; application/json; charset qua', async () => {
    mocks.sendNoticeToUser.mockClear();
    const { POST } = await import('@/app/api/hosp/notice/route');
    const bad = await POST(
      new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
        method: 'POST',
        headers: { 'content-type': 'text/plain' },
        body: JSON.stringify({ user: '000000', message: 'hi' }),
      }),
    );
    expect(bad.status).toBe(415);
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();

    const ok = await POST(
      new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ user: '000000', message: 'hi' }),
      }),
    );
    expect(ok.status).toBe(200);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledTimes(1);
  });
});
