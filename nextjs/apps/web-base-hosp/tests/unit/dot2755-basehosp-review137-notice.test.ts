import { describe, expect, it } from 'vitest';

import {
  buildHubWebSocketUrl,
  parseNoticeNegotiateState,
} from '@/lib/notice-realtime';
import { parseNoticeRecipients } from '@/lib/notice';
import { parseNoticeSendBody } from '@/lib/notice-send';

/**
 * dot-2755 review137 slice5 (respawn dot-2749 blocked, sau
 * dot-2743 hub key colon + negotiate error, khong gui notice
 * that, 0 POST/DB/login): khoa hub orgId:usercode chua
 * canonical hoa o hai duong con sot.
 *
 * NoticeHub goc (HOSP.API Hubs/NoticeHub.cs) khoa phien
 * ConcurrentDictionary ordinal theo Key(orgId, usercode) =
 * orgId + ":" + usercode; NoticeController SendNoticeToUser
 * FindUser(req.orgid, u) cung khoa nguyen van.
 *
 * 1) dot-2743 chan ":" trong user/orgId o duong NOI
 * (parseNoticeNegotiateState/buildHubWebSocketUrl) nhung
 * duong GUI parseNoticeSendBody van nhan segment "b:c":
 * FindUser(org, "b:c") khoa "org:b:c" trung phien cua cap
 * danh tinh khac (org "org:b", user "c" noi tu client khac)
 * — gui nham nguoi/co so, hoac phantom ma ack SUCCESS +
 * recipientCount dem ca. Nay segment chua ":" fail-closed
 * nhu duong noi. msgid khong nam trong khoa hub, giu hop le.
 *
 * 2) Dang Unicode phan ra (NFD, vd go tu macOS: "nguye" +
 * U+0302 + U+0303 + "n") nhin nhu ma NFC "nguyễn" nhung
 * khoa ordinal khac han: phien noi bang identity NFD khong
 * bao gio khop FindUser cua nguoi gui go NFC (UI bao
 * connected gia, khong nhan push), va segment NFD o duong
 * gui la phantom ack SUCCESS; gui ca hai dang cung mot ma
 * thi dedupe khong gop, recipientCount dem 2 cho 1 nguoi.
 * Chuan hoa NFC rieng hai thanh phan khoa hub (user/orgId
 * duong noi, segment nguoi nhan duong gui) de hai duong
 * hoi tu mot khoa — khong chan ma tieng Viet that.
 * token/appId/hubUrl/message/msgid khong nam trong khoa
 * hub: giu nguyen van, khong chuan hoa lang.
 */

// NFD: e + combining circumflex + combining tilde = ễ (NFC U+1EC5).
const USER_NFD = 'nguye\u0302\u0303n';
const USER_NFC = 'nguy\u1ec5n';
// NFD: o + combining horn (+ combining hook) = ơ/ở.
const ORG_NFD = 'co\u031b-so\u031b\u0309';
const ORG_NFC = 'c\u01a1-s\u1edf';

const state = {
  ok: true,
  hubUrl: 'http://127.0.0.1:5333/signalr',
  connectionToken: 'tok-1',
  user: '000000',
  orgId: 'org-top',
  appId: 'newtouch.base.web',
};

describe('dot-2755 segment nguoi nhan chua ":" trung khoa hub (dong bo dot-2743)', () => {
  it('parseNoticeSendBody: ":" trong segment -> tu choi', () => {
    for (const user of ['b:c', ':000000', '000000:', '000000,b:c', 'b:c,000000']) {
      expect(
        parseNoticeSendBody({ user, message: 'Thong bao' }).ok,
        user,
      ).toBe(false);
    }
  });

  it('ma that + msgid chua ":" (ngoai khoa hub) giu hop le', () => {
    const parsed = parseNoticeSendBody({
      user: '000000,bs-01',
      message: 'Thong bao',
      msgid: 'msg:1',
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.recipients).toEqual(['000000', 'bs-01']);
      expect(parsed.msgid).toBe('msg:1');
    }
  });
});

describe('dot-2755 identity khoa hub chuan hoa NFC hai duong noi/gui', () => {
  it('parseNoticeNegotiateState: user/orgId NFD -> NFC, token/appId nguyen van', () => {
    const parsed = parseNoticeNegotiateState({
      ...state,
      user: USER_NFD,
      orgId: ORG_NFD,
      connectionToken: 'tok-e\u0301',
      appId: 'app-e\u0301',
    });
    expect(parsed?.user).toBe(USER_NFC);
    expect(parsed?.orgId).toBe(ORG_NFC);
    expect(parsed?.connectionToken).toBe('tok-e\u0301');
    expect(parsed?.appId).toBe('app-e\u0301');
  });

  it('buildHubWebSocketUrl: user/orgid NFD -> NFC trong query', () => {
    const ws = new URL(
      buildHubWebSocketUrl(state.hubUrl, 'tok-e\u0301', {
        user: USER_NFD,
        orgId: ORG_NFD,
        appId: 'app-e\u0301',
      }),
    );
    expect(ws.searchParams.get('user')).toBe(USER_NFC);
    expect(ws.searchParams.get('orgid')).toBe(ORG_NFC);
    expect(ws.searchParams.get('id')).toBe('tok-e\u0301');
    expect(ws.searchParams.get('appid')).toBe('app-e\u0301');
  });

  it('parseNoticeSendBody: segment NFD -> NFC, NFC+NFD cung ma dedupe con 1', () => {
    const single = parseNoticeSendBody({ user: USER_NFD, message: 'Thong bao' });
    expect(single.ok).toBe(true);
    if (single.ok) {
      expect(single.recipients).toEqual([USER_NFC]);
      expect(single.user).toBe(USER_NFC);
    }
    const both = parseNoticeSendBody({
      user: `${USER_NFC},${USER_NFD}`,
      message: 'Thong bao',
    });
    expect(both.ok).toBe(true);
    if (both.ok) expect(both.recipients).toEqual([USER_NFC]);
  });

  it('identity/message NFC that giu nguyen, message NFD khong bi chuan hoa lang', () => {
    expect(parseNoticeNegotiateState(state)).toEqual({
      hubUrl: state.hubUrl,
      connectionToken: 'tok-1',
      user: '000000',
      orgId: 'org-top',
      appId: 'newtouch.base.web',
      // dot-2845: state them hubTicket (dot-2833), staged null.
      hubTicket: null,
    });
    const parsed = parseNoticeSendBody({
      user: USER_NFC,
      message: `Cha\u0300o ${USER_NFD}`,
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.message).toBe(`Cha\u0300o ${USER_NFD}`);
  });
});

describe('dot-2755 parseNoticeRecipients dong bo duong gui', () => {
  it('segment ":" -> null, NFD -> NFC + dedupe voi NFC', () => {
    expect(parseNoticeRecipients('b:c')).toBeNull();
    expect(parseNoticeRecipients(USER_NFD)).toBe(USER_NFC);
    expect(parseNoticeRecipients(`${USER_NFC},${USER_NFD}`)).toBe(USER_NFC);
    expect(parseNoticeRecipients('000000,bs-01')).toBe('000000,bs-01');
  });
});
