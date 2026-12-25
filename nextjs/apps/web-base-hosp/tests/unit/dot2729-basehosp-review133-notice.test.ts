import { describe, expect, it } from 'vitest';

import { noticeCenterState } from '@/lib/notice-center';
import {
  NoticeGroupSchema,
  NoticeItemSchema,
  parseNoticeRecipients,
  summarizeNotice,
} from '@/lib/notice';
import {
  buildHubWebSocketUrl,
  hasBadNoticeIdentityChars,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';
import { parseNoticeSendBody } from '@/lib/notice-send';

/**
 * dot-2729 review133 slice3 (respawn ke hoach dot-2725 r132
 * BLOCKED execution-risk, khong gui notice that, 0 POST/DB/
 * login): dinh danh notice dong bo tap ky tu gia mao/hong
 * isBadKeyText (alias-guard dot-2706/2713) — fullwidth
 * FF01-FF65/FFE0-FFEF, U+FFFD, noncharacter FDD0-FDEF/
 * FFFE/FFFF/cuoi mat phang, phay, placeholder '&nbsp;' —
 * fail-closed moi be mat dinh danh: schema server
 * (isStrictIdentity/parseNoticeRecipients), client center
 * (GroupTag/SendFrom/AppId strict), notice-send (segment
 * nguoi nhan + msgid), handshake/negotiate (token/identity/
 * hubUrl). Truoc day ma fullwidth/hong/phay qua thanh dinh
 * danh gia: FindUser khop nguyen van khong trung ai ma ack
 * SUCCESS dem phantom, khoa hub orgid|user khong khop dich
 * ma UI bao connected gia (invalid phai invalid-that sau
 * dedupe, bai hoc r96/r119/r122). Text hien thi/message
 * fullwidth/FFFD la noi dung that, giu nguyen; dau tieng
 * Viet/CJK/'*'/'-_.' legacy trong ma giu hop le.
 */

const BAD_IDENTITIES = [
  'ＺＫNotice01', // fullwidth Z K
  '００００００', // fullwidth digits
  'ＭＲＱＣ',
  '000,001', // phay trong ma don
  '000000，0376', // phay fullwidth khong bi split
  '\ufffd', // replacement char
  'g\ufdd01', // noncharacter FDD0
  'g\ufffe1',
  'g\uffff1',
  'g\u{1fffe}1', // cuoi mat phang 1
  'g\u{10ffff}1', // cuoi mat phang 16
  '￥1', // fullwidth yen FFE5
  '&nbsp;',
  '&NBSP;',
];

const group = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao 1',
  GroupDesc: 'Mo ta',
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: 'Tieu de mac dinh',
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

const item = {
  Id: 'n1',
  NoticeId: 'nt1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom thong bao 1',
  Title: 'Tieu de',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: 'Quan tri',
  Recipient: '000001',
  RecipientName: 'Nguoi nhan',
  NoticeStu: 0,
  AppId: 'MRQC',
  AppName: 'Ung dung MRQC',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};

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

describe('dot-2729 hasBadNoticeIdentityChars dong bo isBadKeyText', () => {
  it('tap gia mao/hong -> true; ma that legacy -> false', () => {
    for (const bad of BAD_IDENTITIES) {
      expect(hasBadNoticeIdentityChars(bad), JSON.stringify(bad)).toBe(true);
    }
    for (const good of [
      'ZKNotice01',
      '000000',
      'newtouch.base.web',
      'org-top_1',
      'ma*1',
      'khoa-Đ1', // dau tieng Viet
      '科室01', // CJK legacy
      'a&nbsp;b', // chi placeholder nguyen van moi chan nhu isBadKeyText
    ]) {
      expect(hasBadNoticeIdentityChars(good), JSON.stringify(good)).toBe(
        false,
      );
    }
  });
});

describe('dot-2729 schema server dinh danh gia mao fail-closed', () => {
  it('dinh danh bat buoc fullwidth/FFFD/noncharacter/phay/nbsp -> fail', () => {
    for (const bad of BAD_IDENTITIES) {
      expect(
        NoticeGroupSchema.safeParse({ ...group, GroupTag: bad }).success,
        `group GroupTag=${JSON.stringify(bad)}`,
      ).toBe(false);
      expect(
        NoticeItemSchema.safeParse({ ...item, SendFrom: bad }).success,
        `item SendFrom=${JSON.stringify(bad)}`,
      ).toBe(false);
      // Recipient la danh sach csv: '000,001' la 2 ma that
      // (dot-2582), chi cac dang gia mao con lai moi fail.
      if (bad !== '000,001') {
        expect(
          NoticeItemSchema.safeParse({ ...item, Recipient: bad }).success,
          `item Recipient=${JSON.stringify(bad)}`,
        ).toBe(false);
      }
    }
    expect(
      NoticeGroupSchema.safeParse({ ...group, zt: '\ufffd' }).success,
    ).toBe(false);
    expect(
      NoticeGroupSchema.safeParse({ ...group, Id: 'g\ufdd01' }).success,
    ).toBe(false);
    // Recipient csv hop le giu nguyen; segment rong/gia mao fail.
    expect(
      NoticeItemSchema.parse({ ...item, Recipient: '000001,000002' })
        .Recipient,
    ).toBe('000001,000002');
    for (const bad of [
      '000001,,000002',
      ',000001',
      '000001,',
      '000001,０００００２',
      '000001,&nbsp;',
    ]) {
      expect(
        NoticeItemSchema.safeParse({ ...item, Recipient: bad }).success,
        `Recipient csv=${JSON.stringify(bad)}`,
      ).toBe(false);
    }
  });

  it('dinh danh tuy chon gia mao -> null; summarize khong nhan AppId gia', () => {
    for (const bad of BAD_IDENTITIES) {
      expect(
        NoticeGroupSchema.parse({ ...group, AppId: bad }).AppId,
        `AppId=${JSON.stringify(bad)}`,
      ).toBeNull();
    }
    expect(
      summarizeNotice(
        [{ AppId: 'ＭＲＱＣ' }, { AppId: 'MRQC' }, { AppId: 'MR,QC' }],
        [],
      ).groupAppIds,
    ).toEqual(['MRQC']);
    expect(NoticeItemSchema.parse({ ...item, zt: '\ufffd' }).zt).toBeNull();
  });

  it('text hien thi fullwidth/FFFD giu nguyen van; ma legacy hop le', () => {
    const parsed = NoticeItemSchema.parse({
      ...item,
      GroupName: 'Nhom ＺＫ １',
      Title: 'Thong bao ０１ \ufffd',
      Content: 'Noi dung，day du',
      SendFrom: 'khoa-Đ1',
      Recipient: '科室01',
    });
    expect(parsed.GroupName).toBe('Nhom ＺＫ １');
    expect(parsed.Title).toBe('Thong bao ０１ \ufffd');
    expect(parsed.Content).toBe('Noi dung，day du');
    expect(parsed.SendFrom).toBe('khoa-Đ1');
    expect(parsed.Recipient).toBe('科室01');
  });

  it('parseNoticeRecipients: segment gia mao -> null, dedupe ma that giu', () => {
    expect(parseNoticeRecipients('000000,0376,000000')).toBe('000000,0376');
    for (const bad of [
      '００００００',
      '000000，0376',
      '000000,\ufffd',
      '&nbsp;',
      'g\ufdd01',
    ]) {
      expect(parseNoticeRecipients(bad), JSON.stringify(bad)).toBeNull();
    }
  });
});

describe('dot-2729 notice-center dinh danh gia mao fail-closed', () => {
  it('GroupTag/SendFrom/AppId gia mao -> null ca payload', () => {
    expect(noticeCenterState(centerPayload())).not.toBeNull();
    for (const bad of BAD_IDENTITIES) {
      const byTag = centerPayload();
      byTag.groups[0].GroupTag = bad;
      expect(noticeCenterState(byTag), `GroupTag=${JSON.stringify(bad)}`).toBeNull();
      const byFrom = centerPayload();
      byFrom.inbox[0].SendFrom = bad;
      expect(noticeCenterState(byFrom), `SendFrom=${JSON.stringify(bad)}`).toBeNull();
      const byApp = centerPayload();
      byApp.groups[0].AppId = bad;
      byApp.groupAppIds = [bad];
      expect(noticeCenterState(byApp), `AppId=${JSON.stringify(bad)}`).toBeNull();
    }
  });

  it('ten/tieu de fullwidth giu nguyen; AppId rong van hop le', () => {
    const payload = centerPayload();
    payload.groups[0].GroupName = 'Nhom ＺＫ';
    payload.inbox[0].Title = 'Tieu de ０１';
    expect(noticeCenterState(payload)).not.toBeNull();
    const blankApp = centerPayload();
    blankApp.groups[0].AppId = '';
    blankApp.groupAppIds = [];
    expect(noticeCenterState(blankApp)).not.toBeNull();
  });
});

describe('dot-2729 notice-send segment/msgid gia mao fail-closed', () => {
  it('segment nguoi nhan fullwidth/FFFD/noncharacter/nbsp -> loi', () => {
    expect(
      parseNoticeSendBody({ user: '000000,0376', message: 'Xin chao' }).ok,
    ).toBe(true);
    for (const bad of [
      '００００００',
      '000000，0376',
      '\ufffd',
      'g\ufdd01',
      '&nbsp;',
      '000000,&nbsp;',
    ]) {
      expect(
        parseNoticeSendBody({ user: bad, message: 'Xin chao' }).ok,
        JSON.stringify(bad),
      ).toBe(false);
    }
  });

  it('msgid phay/fullwidth/nbsp -> loi; message fullwidth giu nguyen', () => {
    for (const bad of ['msg,01', 'ｍｓｇ01', '&nbsp;', 'msg\ufffd01']) {
      expect(
        parseNoticeSendBody({
          user: '000000',
          message: 'Xin chao',
          msgid: bad,
        }).ok,
        JSON.stringify(bad),
      ).toBe(false);
    }
    const ok = parseNoticeSendBody({
      user: '000000',
      message: 'Thong bao ０１，day du',
      msgid: 'msg-01',
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.message).toBe('Thong bao ０１，day du');
  });
});

describe('dot-2729 handshake/negotiate gia mao fail-closed', () => {
  it('parseNegotiateResponse: token gia mao -> throw', () => {
    expect(
      parseNegotiateResponse({
        connectionToken: 'tok-1',
        availableTransports: transports,
      }),
    ).toEqual({ connectionToken: 'tok-1' });
    for (const token of ['ｔｏｋ-1', 'tok,1', 'tok\ufffd1', '&nbsp;']) {
      expect(
        () =>
          parseNegotiateResponse({
            connectionToken: token,
            availableTransports: transports,
          }),
        JSON.stringify(token),
      ).toThrow();
    }
  });

  it('parseNoticeNegotiateState: identity/token/hubUrl gia mao -> null', () => {
    expect(parseNoticeNegotiateState(negotiateState)).not.toBeNull();
    for (const bad of [
      { ...negotiateState, user: '００００００' },
      { ...negotiateState, orgId: 'org,top' },
      { ...negotiateState, appId: 'ＭＲＱＣ' },
      { ...negotiateState, connectionToken: 'ｔｏｋ-1' },
      { ...negotiateState, hubUrl: 'http://ｌｏｃａｌｈｏｓｔ:5333/signalr' },
      { ...negotiateState, hubUrl: 'http://127.0.0.1:5333/signalr\ufffd' },
    ]) {
      expect(parseNoticeNegotiateState(bad), JSON.stringify(bad)).toBeNull();
    }
  });

  it('buildHubWebSocketUrl: identity/token/hubUrl gia mao -> throw', () => {
    const hub = 'http://127.0.0.1:5333/signalr';
    const identity = { user: '000000', orgId: 'org-top', appId: 'MRQC' };
    expect(buildHubWebSocketUrl(hub, 'tok-1', identity)).toContain('ws://');
    expect(() =>
      buildHubWebSocketUrl(hub, 'ｔｏｋ-1', identity),
    ).toThrow();
    expect(() =>
      buildHubWebSocketUrl(hub, 'tok-1', { ...identity, user: '００００００' }),
    ).toThrow();
    expect(() =>
      buildHubWebSocketUrl(hub, 'tok-1', { ...identity, orgId: 'org,top' }),
    ).toThrow();
    expect(() =>
      buildHubWebSocketUrl(
        'http://ｌｏｃａｌｈｏｓｔ:5333/signalr',
        'tok-1',
        identity,
      ),
    ).toThrow();
  });
});
