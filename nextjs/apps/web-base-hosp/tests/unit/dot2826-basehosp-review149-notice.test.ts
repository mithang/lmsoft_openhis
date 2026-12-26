import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2826 review149 slice2 (Notice X-16/A081/A114/A115, sau
 * dot-2821 identity echo/bfcache/rate-limit doc). Planning/Review
 * (senior tu approve, quy trinh 6 buoc): doi chieu matrix
 * verify386 (439/461, X-16/A081/A114/A115 PARTIAL) +
 * decisions-vn-group34 (least-privilege, du lieu suc khoe nhay
 * cam) + SQL goc MsgQueueDmnService.NoticeQuery (a.ZT='1',
 * khong select a.zt/b.zt) + spec gui dot-2681/2703 (ZWJ/ZWNJ
 * trong text that hop le). Residual con do duoc bang code trong
 * pham vi lib/notice* + components/*Notice*:
 * (1) ZWJ/ZWNJ la thanh phan text that (emoji ghep, script) duoc
 *     duong gui + field tuy chon chap nhan, nhung GroupName bat
 *     buoc (reqDisplayStr dung hasInvisibleNoticeChars) bi 502 ca
 *     hop tin va tin realtime/loi hub bi go ZWJ/ZWNJ lam noi dung
 *     hien thi lech ack nguyen van; tin chi ZWJ van phai invalid.
 * (2) Dong hop tin zt da xoa mem ('0'/0/false, vendor cu khong
 *     loc a.ZT) van hien; zt ngoai mien ('2'...) la du lieu hong
 *     phai fail-closed nhu nhom dot-2777. Vang/null zt hop le vi
 *     SQL goc khong select a.zt.
 * (3) NoticeCenter r.json() khong tran (negotiate/send da tran
 *     dot-2816, hop tin duoc mien tru vo han), load cu tra 403
 *     sau load moi van redirect /forbidden (seq kiem sau
 *     forbidden), SendFromName trang ASCII che ma nguoi gui.
 * (4) Form gui chi kiem trang: ma nhan chua ':'/ky tu an/trung
 *     segment rong, message chi ky tu an/deceptive deu POST chac
 *     chan 400 thay loi inline canh o + focus (0 POST); dang gui
 *     van sua duoc ban nhap roi thanh cong xoa message moi soan.
 * (5) Pure helper fail-open khi state hong: frame-rate count
 *     NaN/am vuot tran, transferFormats flood, buildHubWebSocket-
 *     Url identity null nem TypeError thay loi generic.
 * Khong gui notice that, khong login/ghi DB; probe truly-invalid
 * (ZZFAKE-NOT-EXIST, ky tu an) chi o validator thuan.
 */

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = vi.fn();
  },
  ApiError: class extends Error {
    code?: number;
  },
}));
vi.mock('@/lib/env', () => ({ manageApiUrl: () => 'http://127.0.0.1:8016' }));
vi.mock('@/lib/manage-api', () => ({
  getAppToken: vi.fn(async () => 'token-test'),
  manageEnvelope: (data: unknown, organizeId: string) => ({ Data: data, OrganizeId: organizeId }),
  typedRows: (schema: unknown) => schema,
}));

import {
  normalizeNoticeItems,
  NoticeGroupSchema,
  NoticeItemSchema,
  type NoticeGroup,
  type NoticeItem,
} from '@/lib/notice';
import {
  NOTICE_CENTER_RESPONSE_MAX_LENGTH,
  noticeSenderDisplay,
} from '@/lib/notice-center';
import { noticeSendFieldError } from '@/lib/notice-client';
import {
  buildHubWebSocketUrl,
  noticeFrameRateDecision,
  parseNegotiateResponse,
  sanitizeHubErrorText,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';

const group: NoticeGroup = {
  Id: 'g1',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom dang dung',
  GroupDesc: null,
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: null,
  AppId: 'MRQC',
  OrganizeId: 'org-1',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};
const item: NoticeItem = {
  Id: null,
  NoticeId: null,
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom dang dung',
  Title: 'Tieu de',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: null,
  Recipient: '000001',
  NoticeStu: 1,
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};

const read = (rel: string) =>
  readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot2826 ZWJ/ZWNJ text that khong bi 502/go lang', () => {
  it('GroupName chua ZWJ/ZWNJ/variation selector trong text that qua schema', () => {
    for (const name of [
      'Gia dinh \u{1F468}\u200d\u{1F469}',
      'Nhom a\u200cb',
      'Yeu thuong \u2764\ufe0f',
    ]) {
      expect(NoticeGroupSchema.parse({ ...group, GroupName: name }).GroupName).toBe(name);
      expect(NoticeItemSchema.parse({ ...item, GroupName: name }).GroupName).toBe(name);
    }
    // Chi ky tu an / bidi / dieu khien van fail-closed.
    for (const name of ['\u200b', '\u200d', 'Nhom\u202e1', 'Nhom\u0007']) {
      expect(() => NoticeGroupSchema.parse({ ...group, GroupName: name })).toThrow();
    }
  });

  it('tin realtime giu ZWJ/ZWNJ, van go deceptive/bidi, chi-ZWJ khong phai tin', () => {
    const msg = toNoticeRealtimeMessage({
      type: 1,
      target: 'sendToUser',
      arguments: ['Gia dinh \u{1F468}\u200d\u{1F469} a\u200cb\u200b\u202e'],
    });
    expect(msg?.text).toBe('Gia dinh \u{1F468}\u200d\u{1F469} a\u200cb');
    expect(
      toNoticeRealtimeMessage({ type: 1, target: 'sendToUser', arguments: ['\u200d\u200c'] }),
    ).toBeNull();
    const show = toNoticeRealtimeMessage({
      type: 1,
      target: 'showMessage',
      arguments: ['nick,Noi dung \u{1F468}\u200d\u{1F469},2026-12-26'],
    });
    expect(show?.text).toContain('\u{1F468}\u200d\u{1F469}');
    expect(sanitizeHubErrorText('Loi \u{1F468}\u200d\u{1F469}')).toBe(
      'Loi \u{1F468}\u200d\u{1F469}',
    );
    expect(sanitizeHubErrorText('\u200d')).toBeNull();
  });
});

describe('dot2826 dong hop tin zt da xoa mem/hong', () => {
  it('zt 0/0/false bi an, vang/null/1/true/\'1\' giu, zt ngoai mien throw', () => {
    const rows: NoticeItem[] = [
      { ...item, Title: 'Song', zt: null },
      { ...item, Title: 'Xoa mem chuoi', zt: '0' },
      { ...item, Title: 'Xoa mem so', zt: 0 },
      { ...item, Title: 'Xoa mem bool', zt: false },
      { ...item, Title: 'Hieu luc', zt: '1' },
    ];
    expect(normalizeNoticeItems(rows, '000001').map((r) => r.Title)).toEqual([
      'Song',
      'Hieu luc',
    ]);
    // Duong khong scope cung khong tra dong da xoa mem.
    expect(normalizeNoticeItems(rows).map((r) => r.Title)).toEqual(['Song', 'Hieu luc']);
    for (const zt of ['2', 2, 'true'] as const) {
      expect(() => normalizeNoticeItems([{ ...item, zt }], '000001')).toThrow();
    }
  });
});

describe('dot2826 NoticeCenter tran body/seq cu/nguoi gui trang', () => {
  it('tran response hop tin huu han du cho spec toi da, component khong r.json()', () => {
    expect(NOTICE_CENTER_RESPONSE_MAX_LENGTH).toBeGreaterThan(26_000_000);
    expect(NOTICE_CENTER_RESPONSE_MAX_LENGTH).toBeLessThanOrEqual(67_108_864);
    const center = read('src/components/NoticeCenter.tsx');
    expect(center).not.toContain('r.json()');
    expect(center).toContain('NOTICE_CENTER_RESPONSE_MAX_LENGTH');
    expect(center).toContain('parseNoticeJsonText');
    // Seq kiem truoc forbidden: load cu 403 khong redirect de load moi.
    expect(center.indexOf('seq !== seqRef.current')).toBeLessThan(
      center.indexOf('forbiddenRedirectPath(r.status)'),
    );
    expect(center).toContain('noticeSenderDisplay');
  });

  it('SendFromName trang/null thi hien ma nguoi gui, co ten thi giu ten', () => {
    expect(noticeSenderDisplay({ SendFrom: '000000', SendFromName: '   ' })).toBe('000000');
    expect(noticeSenderDisplay({ SendFrom: '000000', SendFromName: '' })).toBe('000000');
    expect(noticeSenderDisplay({ SendFrom: '000000', SendFromName: null })).toBe('000000');
    expect(noticeSenderDisplay({ SendFrom: '000000' })).toBe('000000');
    expect(noticeSenderDisplay({ SendFrom: '000000', SendFromName: 'Nguyen Van A' })).toBe(
      'Nguyen Van A',
    );
  });
});

describe('dot2826 form gui validate truoc POST + khoa ban nhap khi gui', () => {
  it('ma nhan/message chac chan 400 o BFF thi loi inline dung o, hop le thi null', () => {
    expect(noticeSendFieldError('', 'hi')?.field).toBe('recipients');
    expect(noticeSendFieldError('ZZFAKE-NOT-EXIST', '')?.field).toBe('message');
    for (const user of [
      'ZZFAKE-NOT-EXIST,,000001',
      'a:b',
      '000\u200b000',
      '000 000',
      Array.from({ length: 501 }, (_, i) => `ZZ${i}`).join(','),
      'Z'.repeat(129),
    ]) {
      expect(noticeSendFieldError(user, 'hi')?.field).toBe('recipients');
    }
    for (const message of ['\u200b\u200d', 'hi\u202ethere', 'hi\u0085there', 'x'.repeat(8001)]) {
      expect(noticeSendFieldError('ZZFAKE-NOT-EXIST', message)?.field).toBe('message');
    }
    expect(noticeSendFieldError('ZZFAKE-NOT-EXIST, ZZFAKE-NOT-EXIST', 'Gia dinh \u{1F468}\u200d\u{1F469}')).toBeNull();
  });

  it('component dung helper + disabled input/textarea khi busy', () => {
    const form = read('src/components/NoticeSendForm.tsx');
    expect(form).toContain('noticeSendFieldError');
    expect(form.match(/disabled=\{busy\}/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe('dot2826 pure helper fail-closed khi state hong', () => {
  it('frame-rate state count/window hong thi exceeded, state dung thi nhu cu', () => {
    expect(
      noticeFrameRateDecision({ windowStartMs: 0, count: Number.NaN }, 1, 1000).exceeded,
    ).toBe(true);
    expect(noticeFrameRateDecision({ windowStartMs: 0, count: -5 }, 1, 1000).exceeded).toBe(true);
    expect(
      noticeFrameRateDecision({ windowStartMs: Number.NaN, count: 0 }, 1, 1000).exceeded,
    ).toBe(true);
    expect(noticeFrameRateDecision({ windowStartMs: 0, count: 1 }, 1, 1000).exceeded).toBe(false);
  });

  it('transferFormats flood + identity null fail-closed loi generic', () => {
    expect(() =>
      parseNegotiateResponse({
        connectionToken: 'token-1',
        availableTransports: [
          { transport: 'WebSockets', transferFormats: ['Text', ...Array(100).fill('Binary')] },
        ],
      }),
    ).toThrow();
    expect(
      parseNegotiateResponse({
        connectionToken: 'token-1',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
      }).connectionToken,
    ).toBe('token-1');
    expect(() =>
      buildHubWebSocketUrl(
        'http://127.0.0.1:5333/signalr',
        'token-1',
        null as never,
      ),
    ).toThrow(/Thiếu thông tin kết nối hub/);
  });
});
