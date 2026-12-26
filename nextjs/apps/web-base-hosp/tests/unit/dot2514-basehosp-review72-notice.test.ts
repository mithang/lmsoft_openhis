import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildHubWebSocketUrl,
  parseNegotiateResponse,
  parseNoticeNegotiateState,
  parseSignalRFrames,
  signalRCloseDecision,
  signalRHandshakeError,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';
import { noticeCenterState } from '@/lib/notice-center';
import { parseNoticeSendAck } from '@/lib/notice-client';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';

/**
 * dot-2514 review72 slice2 Notice A081/A114/A115.
 * Goc: Home/Notice (phong tro chuyen SignalR, qs user/orgid),
 * Notice/Get broadcast showMessage "nick,id,DateTime",
 * Notice/SendNoticeToUser Split(',') + FindUser(orgid,u) +
 * SendAsync("sendToUser", message). Cac vong truoc da dong
 * validator gui/ack/403/center-state co ban; vong nay soi
 * residual typed/fail-closed o duong nhan realtime + center:
 * - negotiate client cast truthy: hubUrl/token/user/org/app
 *   non-string/trang qua, build URL nem hoac khoa hub sai ma
 *   UI van bao dang ket noi; hubUrl khong phai http(s) bi ep ws.
 * - parseNegotiateResponse tra token chua trim, WebSockets
 *   chi Binary (JSON protocol can Text) van qua.
 * - showMessage than rong / broadcast thieu message thanh
 *   dong trang/ten nguoi gui gia; args sai kieu bi ep ''.
 * - handshake error sai kieu -> connected gia; close frame
 *   allowReconnect=false bi bo qua -> reconnect hammer;
 *   buffer khung khong tran -> hub hong bom vo han.
 * - noticeCenterState: groupAppIds lech groups van qua (text
 *   hop tin rong bia ung dung), inbox thieu SendFrom/CreateTime
 *   (BFF reqStr) van qua.
 * - CreateTime chi kiem khong trang: "hom qua"/2023-02-30
 *   hien nhu thoi gian that (probe vendor yyyy-MM-dd HH:mm:ss.fff).
 * - ack count >500 (tran BFF) o parseNoticeSendAck van qua.
 * - form gui: double-click truoc khi busy render gui trung.
 */

const negotiateOk = {
  ok: true,
  hubUrl: 'http://127.0.0.1:5333/signalr',
  connectionToken: 'tok-1',
  user: '000000',
  orgId: 'org-top',
  appId: 'newtouch.base.web',
};

describe('dot2514 A081/A114 negotiate typed fail-closed', () => {
  it('hop le giu nguyen; lech spec -> null (dot-2703: khong trim lang identity)', () => {
    expect(parseNoticeNegotiateState(negotiateOk)).toEqual({
      hubUrl: negotiateOk.hubUrl,
      connectionToken: 'tok-1',
      user: '000000',
      orgId: 'org-top',
      appId: 'newtouch.base.web',
      // dot-2833: hubTicket vang = staged null.
      hubTicket: null,
    });
    expect(parseNoticeNegotiateState({ ...negotiateOk, user: ' 000000 ' })).toBeNull();
    for (const bad of [
      null,
      [],
      { ...negotiateOk, ok: false },
      { ...negotiateOk, hubUrl: 5333 },
      { ...negotiateOk, hubUrl: '   ' },
      { ...negotiateOk, hubUrl: 'ftp://127.0.0.1/signalr' },
      { ...negotiateOk, hubUrl: 'ws://127.0.0.1/signalr' },
      { ...negotiateOk, hubUrl: 'http://user:pass@127.0.0.1/signalr' },
      { ...negotiateOk, hubUrl: 'khong-phai-url' },
      { ...negotiateOk, connectionToken: {} },
      { ...negotiateOk, connectionToken: '  ' },
      { ...negotiateOk, user: ['000000'] },
      { ...negotiateOk, orgId: ' ' },
      { ...negotiateOk, appId: null },
    ]) {
      expect(parseNoticeNegotiateState(bad)).toBeNull();
    }
  });

  it('parseNegotiateResponse: token nguyen van (dot-2703 khong trim lang), WebSockets phai co Text', () => {
    expect(
      parseNegotiateResponse({
        connectionToken: 'tok-1',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text', 'Binary'] }],
      }),
    ).toEqual({ connectionToken: 'tok-1' });
    expect(() =>
      parseNegotiateResponse({
        connectionToken: ' tok-1 ',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text', 'Binary'] }],
      }),
    ).toThrow();
    expect(() =>
      parseNegotiateResponse({
        connectionToken: 'tok',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Binary'] }],
      }),
    ).toThrow();
    expect(() =>
      parseNegotiateResponse({
        connectionToken: 'tok',
        availableTransports: [{ transport: 'WebSockets' }],
      }),
    ).toThrow();
  });

  it('buildHubWebSocketUrl: chi http(s) + identity/token khong trang', () => {
    expect(() =>
      buildHubWebSocketUrl('ftp://127.0.0.1/signalr', 'tok', { user: 'u', orgId: 'o', appId: 'a' }),
    ).toThrow();
    expect(() =>
      buildHubWebSocketUrl('http://127.0.0.1/signalr', ' ', { user: 'u', orgId: 'o', appId: 'a' }),
    ).toThrow();
    expect(() =>
      buildHubWebSocketUrl('http://127.0.0.1/signalr', 'tok', { user: ' ', orgId: 'o', appId: 'a' }),
    ).toThrow();
  });
});

describe('dot2514 A114/A115 tin realtime khong dong trang/gia', () => {
  it('showMessage than rong -> null; hop le giu dau phay trong than', () => {
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'showMessage', arguments: ['nick,,2026-12-25'] }),
    ).toBeNull();
    expect(toNoticeRealtimeMessage({ type: 1, target: 'showMessage', arguments: [',,'] })).toBeNull();
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'showMessage', arguments: ['nick,  ,2026-12-25'] }),
    ).toBeNull();
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'showMessage', arguments: [{ nick: 1 }] }),
    ).toBeNull();
  });

  it('broadcast phai co message string khong trang, khong lay ten lam tin', () => {
    for (const target of ['addNewMessageToPage', 'addContosoChatMessageToPage', 'broadcastMessage']) {
      expect(toNoticeRealtimeMessage({ type: 1, target, arguments: ['Ten nguoi gui'] })).toBeNull();
      expect(toNoticeRealtimeMessage({ type: 1, target, arguments: ['Ten', '  '] })).toBeNull();
      expect(toNoticeRealtimeMessage({ type: 1, target, arguments: ['Ten', { x: 1 }] })).toBeNull();
      expect(toNoticeRealtimeMessage({ type: 1, target, arguments: [{ x: 1 }, 'Noi dung'] })).toEqual({
        target,
        text: 'Noi dung',
      });
      expect(toNoticeRealtimeMessage({ type: 1, target, arguments: ['Ten', 'Noi dung'] })).toEqual({
        target,
        text: 'Ten: Noi dung',
      });
    }
  });

  it('handshake error sai kieu khong thanh connected gia', () => {
    expect(signalRHandshakeError({})).toBeNull();
    expect(signalRHandshakeError({ error: 'hub tu choi' })).toBe('hub tu choi');
    expect(signalRHandshakeError({ error: { code: 1 } })).not.toBeNull();
    expect(signalRHandshakeError({ error: '' })).not.toBeNull();
    expect(signalRHandshakeError({ error: null })).not.toBeNull();
  });

  it('close frame: allowReconnect chi khi true that', () => {
    expect(signalRCloseDecision({ type: 6 })).toBeNull();
    expect(signalRCloseDecision({ type: 7, allowReconnect: false })).toEqual({
      allowReconnect: false,
      error: null,
    });
    expect(signalRCloseDecision({ type: 7, allowReconnect: true, error: 'mat ket noi' })).toEqual({
      allowReconnect: true,
      error: 'mat ket noi',
    });
    expect(signalRCloseDecision({ type: 7, allowReconnect: 'true' })?.allowReconnect).toBe(false);
    expect(signalRCloseDecision({ type: 7 })?.allowReconnect).toBe(false);
  });

  it('buffer khung co tran: rest qua lon -> overflow, khong giu vo han', () => {
    const huge = 'x'.repeat(300_000);
    const parsed = parseSignalRFrames(huge);
    expect(parsed.overflow).toBe(true);
    expect(parsed.rest).toBe('');
    const ok = parseSignalRFrames('{"type":6}\u001e{"type":6');
    expect(ok.overflow).toBe(false);
    expect(ok.messages).toHaveLength(1);
    expect(ok.rest).toBe('{"type":6');
  });
});

describe('dot2514 A081 center-state + CreateTime typed', () => {
  const group = {
    GroupTag: 'ZKNotice01',
    GroupName: 'Nhom 1',
    GroupDesc: null,
    DefaultTitle: null,
    AppId: 'MRQC',
  };
  const item = {
    Id: null,
    GroupTag: 'ZKNotice01',
    GroupName: 'Nhom 1',
    Title: 'Tieu de',
    Content: 'Noi dung',
    SendFromName: null,
    SendFrom: '000000',
    CreateTime: '2023-11-30 21:33:46.497',
  };
  const state = {
    ok: true,
    groups: [group],
    inbox: [item],
    groupCount: 1,
    inboxCount: 1,
    groupAppIds: ['MRQC'],
  };

  it('hop le giu nguyen; groupAppIds lech groups -> null', () => {
    expect(noticeCenterState(state)).not.toBeNull();
    expect(noticeCenterState({ ...state, groupAppIds: ['UNG-DUNG-GIA'] })).toBeNull();
    expect(noticeCenterState({ ...state, groupAppIds: ['MRQC', 'MRQC'] })).toBeNull();
    expect(noticeCenterState({ ...state, groupAppIds: [' '] })).toBeNull();
    expect(noticeCenterState({ ...state, groupAppIds: [] })).toBeNull();
    // AppId null/trang o groups -> groupAppIds phai rong (summarizeNotice).
    expect(
      noticeCenterState({ ...state, groups: [{ ...group, AppId: null }], groupAppIds: [] }),
    ).not.toBeNull();
    // dot-2703: AppId dinh danh khong trim lang nua.
    expect(
      noticeCenterState({ ...state, groups: [{ ...group, AppId: ' MRQC ' }], groupAppIds: ['MRQC'] }),
    ).toBeNull();
  });

  it('inbox thieu SendFrom/CreateTime/GroupTag (BFF reqStr) -> null', () => {
    for (const field of ['SendFrom', 'CreateTime', 'GroupTag'] as const) {
      expect(noticeCenterState({ ...state, inbox: [{ ...item, [field]: null }] })).toBeNull();
      expect(noticeCenterState({ ...state, inbox: [{ ...item, [field]: '  ' }] })).toBeNull();
    }
  });

  it('CreateTime schema: format vendor + ngay that, rac -> fail', () => {
    const groupRow = {
      Id: 'g1',
      GroupTag: 'ZKNotice01',
      GroupName: 'Nhom 1',
      GroupYwlx: 0,
      NoticeRange: 2,
      OrganizeId: 'org-1',
      CreateTime: '2023-11-30 21:33:46.497',
      zt: '1',
    };
    expect(NoticeGroupSchema.safeParse(groupRow).success).toBe(true);
    expect(
      NoticeGroupSchema.safeParse({ ...groupRow, CreateTime: '2023-11-30T21:33:46' }).success,
    ).toBe(true);
    for (const bad of ['hom qua', '2023-02-30 10:00:00', '2023-11-30 25:00:00', '30/11/2023']) {
      expect(NoticeGroupSchema.safeParse({ ...groupRow, CreateTime: bad }).success).toBe(false);
    }
    const itemRow = {
      GroupTag: 'ZKNotice01',
      GroupName: 'Nhom 1',
      SendFrom: '000000',
      Recipient: '0376',
      NoticeStu: 0,
      CreateTime: '2023-11-30 21:33:46.497',
    };
    expect(NoticeItemSchema.safeParse(itemRow).success).toBe(true);
    expect(NoticeItemSchema.safeParse({ ...itemRow, CreateTime: 'khong-phai-ngay' }).success).toBe(
      false,
    );
  });
});

describe('dot2514 A115 ack tran + form chong gui trung (wiring)', () => {
  it('parseNoticeSendAck: count vuot tran 500 BFF -> null', () => {
    expect(parseNoticeSendAck({ ok: true, data: { recipientCount: 500 } })).toBe(500);
    expect(parseNoticeSendAck({ ok: true, data: { recipientCount: 501 } })).toBeNull();
  });

  it('component wire validator moi, khong cast truthy negotiate', () => {
    const realtime = readFileSync(
      join(process.cwd(), 'src/components/NoticeRealtime.tsx'),
      'utf8',
    );
    expect(realtime).toContain('parseNoticeNegotiateState(json)');
    expect(realtime).toContain('signalRHandshakeDecision(msg)');
    expect(realtime).toContain('signalRCloseDecision(msg)');
    expect(realtime).toContain('overflow');
    expect(realtime).not.toContain('!json.hubUrl');
    const form = readFileSync(join(process.cwd(), 'src/components/NoticeSendForm.tsx'), 'utf8');
    expect(form).toContain('busyRef');
    expect(form).toContain('maxLength={8000}');
  });
});
