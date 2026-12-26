import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2791 review143 slice2 (Notice A081/A114/A115/X-16, MsgQueue/hub/group):
 * - MsgQueueDmnService.NoticeQuery SQL loc a.CreateTime>=@ksrq AND
 *   <=@jsrq; caller goc MRQC gui ksrq/jsrq, BFF cu gui Data={} nen
 *   ksrq/jsrq null -> so sanh voi NULL khong bao gio dung -> hop tin
 *   rong vinh vien gia (ke ca khi AppId khop).
 * - SQL khong loc Recipient/NoticeStu: mo cua so ngay ma khong loc
 *   o BFF thi moi user dang nhap doc thong bao cua nguoi khac
 *   (Content co the chua thong tin benh an, mau MRQC) + tin chua
 *   gui (NoticeStu 0/9). Least-privilege (decisions-vn-group34):
 *   chi tin da gui/da doc (1/2), RecipientType user, dung ma
 *   nguoi nhan (segment csv nguyen van NFC) hoac pham vi toan
 *   vien/khong gioi han (NoticeRange 0/1).
 * - SQL khong select b.zt: tin cua nhom da xoa mem van hien ->
 *   doi chieu GroupTag voi nhom zt='1' dang hieu luc o BFF.
 * - GetNoticeGroup where OrganizeId+zt o vendor nhung BFF khong
 *   kiem dong tra ve dung co so session/trung khoa chinh Id.
 * - Field SQL/VO select nhung khong hien thi (ContentData/
 *   OpenPathPara chua tham so benh an, DefaultContent template,
 *   enum RecipientType/QueueExecType...) bi strip lang khong
 *   kiem spec; Recipient tran 256 trong khi entity ghi danh
 *   sach >1000 moi tach lan gui -> dong that dai hon bi 502.
 * - Hub khong auth: target broadcast (showMessage/addNewMessage-
 *   ToPage/...) ai noi hub cung gia mao duoc, chi sendToUser la
 *   duong API co auth SendNoticeToUser -> UI phai danh dau
 *   chua xac thuc nguon cho broadcast.
 */

const mocks = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post = mocks.post;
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
  filterNoticeInboxToActiveGroups,
  getNoticeInbox,
  normalizeNoticeGroups,
  normalizeNoticeItems,
  noticeInboxQueryData,
  NoticeGroupSchema,
  NoticeItemSchema,
  type NoticeGroup,
  type NoticeItem,
} from '@/lib/notice';
import { isVerifiedNoticeTarget } from '@/lib/notice-realtime';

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
  Recipient: '000001,000002',
  NoticeStu: 1,
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};

beforeEach(() => mocks.post.mockReset());

describe('dot2791 notice MsgQueue window + recipient scope', () => {
  it('noticeInboxQueryData gui ksrq/jsrq that + Recipient session', () => {
    const data = noticeInboxQueryData('000001', new Date(2026, 11, 26, 10, 0, 0));
    expect(data.Recipient).toBe('000001');
    expect(data.ksrq).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(data.jsrq).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(data.ksrq < '2023-11-30 21:33:46').toBe(true);
    expect(data.jsrq > '2026-12-26 10:00:00').toBe(true);
  });

  it('getNoticeInbox gui cua so ngay o nguon, loc nguoi nhan o BFF', async () => {
    mocks.post.mockResolvedValue([
      item,
      { ...item, Recipient: '000009', Title: 'Cua nguoi khac' },
      { ...item, NoticeStu: 9, Title: 'Chua gui' },
    ]);
    const rows = await getNoticeInbox('org-1', '000001');
    expect(rows.map((r) => r.Title)).toEqual(['Tieu de']);
    const [path, envelope] = mocks.post.mock.calls[0] as [
      string,
      { Data: Record<string, unknown>; OrganizeId: string },
    ];
    expect(path).toBe('/api/MsgQueue/NoticeQuery');
    expect(envelope.OrganizeId).toBe('org-1');
    expect(envelope.Data.Recipient).toBe('000001');
    expect(typeof envelope.Data.ksrq).toBe('string');
    expect(typeof envelope.Data.jsrq).toBe('string');
  });

  it('normalize scope: segment nguyen van, range toan vien, group-type/chua gui bi an', () => {
    const rows = [
      item,
      { ...item, Recipient: '0000010', Title: 'Trung tien to' },
      { ...item, Recipient: '000009', NoticeRange: 1, Title: 'Toan vien' },
      { ...item, Recipient: '000009', NoticeRange: 0, Title: 'Khong gioi han' },
      { ...item, Recipient: '000009', NoticeRange: 20, Title: 'Pham vi khoa' },
      { ...item, RecipientType: 2, Title: 'Nhom nguoi dung' },
      { ...item, NoticeStu: 0, Title: 'Chua gui' },
      { ...item, NoticeStu: 2, Title: 'Da doc' },
    ] as NoticeItem[];
    expect(normalizeNoticeItems(rows, '000001').map((r) => r.Title)).toEqual([
      'Tieu de',
      'Toan vien',
      'Da doc', // dot-2804: NoticeRange=0 khong bypass Recipient
    ]);
    // Khong scope (duong cu/test cu) giu nguyen toan bo dong.
    expect(normalizeNoticeItems(rows)).toHaveLength(rows.length);
    expect(() => normalizeNoticeItems(rows, '  ')).toThrow();
    expect(() => normalizeNoticeItems(rows, 'a:b')).toThrow();
  });

  it('tin cua nhom da xoa mem (khong con trong nhom hieu luc) bi an', () => {
    const rows = [item, { ...item, GroupTag: 'ZKNoticeDeleted' }];
    expect(filterNoticeInboxToActiveGroups(rows, [group])).toEqual([item]);
    expect(filterNoticeInboxToActiveGroups(rows, [])).toEqual([]);
  });
});

describe('dot2791 notice group org-scope + field spec', () => {
  it('nhom khac co so session / trung Id -> throw tuong minh', () => {
    expect(normalizeNoticeGroups([group], 'org-1')).toEqual([group]);
    expect(() => normalizeNoticeGroups([{ ...group, OrganizeId: 'org-2' }], 'org-1')).toThrow(
      /tổ chức|OrganizeId/,
    );
    expect(() => normalizeNoticeGroups([group, { ...group, GroupTag: 'ZKNotice02' }])).toThrow(
      /trùng|Id/,
    );
  });

  it('field select-khong-hien thi kiem spec roi cat, enum ngoai mien fail-closed', () => {
    const okItem = NoticeItemSchema.parse({
      ...item,
      GroupDesc: 'Mo ta',
      ContentData: '{"zyh":"BN001"}',
      OpenPath: '/benh-an',
      OpenPathPara: 'zyh=BN001',
      NoticeGroupId: 'g1',
      GroupYwlx: 2,
      NoticeRange: 2,
      RecipientType: 1,
      QueueExecType: 1,
      ExecCron: '0 0 * * *',
    });
    expect(okItem.ContentData).toBeUndefined();
    expect(okItem.OpenPathPara).toBeUndefined();
    expect(okItem.ExecCron).toBeUndefined();
    expect(okItem.RecipientType).toBe(1);
    expect(okItem.NoticeRange).toBe(2);
    for (const bad of [
      { ContentData: { zyh: 'BN001' } },
      { OpenPathPara: 123 },
      { NoticeGroupId: 'g 1' },
      { GroupYwlx: 999 },
      { NoticeRange: 999 },
      { RecipientType: 999 },
      { QueueExecType: 999 },
      { ExecCron: 'x'.repeat(2001) },
    ]) {
      expect(NoticeItemSchema.safeParse({ ...item, ...bad }).success).toBe(false);
    }
    const okGroup = NoticeGroupSchema.parse({
      ...group,
      DefaultContent: 'template {0}',
      DefaultContentData: '{"zyh":"BN001"}',
      DefaultOpenPath: '/benh-an',
      DefaultOpenPathPara: 'zyh={0}',
    });
    expect(okGroup.DefaultContent).toBeUndefined();
    expect(okGroup.DefaultContentData).toBeUndefined();
    expect(NoticeGroupSchema.safeParse({ ...group, DefaultContentData: { a: 1 } }).success).toBe(false);
    expect(NoticeGroupSchema.safeParse({ ...group, DefaultOpenPath: 1 }).success).toBe(false);
  });

  it('Recipient danh sach dai that (>256, entity tach o >1000) khong 502 oan', () => {
    const many = Array.from({ length: 80 }, (_, i) => `u${String(i).padStart(5, '0')}`).join(',');
    expect(many.length).toBeGreaterThan(256);
    expect(NoticeItemSchema.safeParse({ ...item, Recipient: many }).success).toBe(true);
    expect(
      NoticeItemSchema.safeParse({ ...item, Recipient: `${many},` }).success,
    ).toBe(false);
  });
});

describe('dot2791 hub broadcast chua xac thuc nguon', () => {
  it('chi sendToUser la duong co auth', () => {
    expect(isVerifiedNoticeTarget('sendToUser')).toBe(true);
    for (const t of ['showMessage', 'addNewMessageToPage', 'addContosoChatMessageToPage', 'broadcastMessage', 'addChatMessage', 'khac', '']) {
      expect(isVerifiedNoticeTarget(t)).toBe(false);
    }
  });
});
