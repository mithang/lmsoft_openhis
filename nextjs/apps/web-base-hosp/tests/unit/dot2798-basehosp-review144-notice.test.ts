import { describe, expect, it, vi } from 'vitest';

/**
 * dot-2798 review144 slice3 (Notice X-16/A081/A114/A115, residual
 * sau dot-2791 hop tin):
 * - MsgNoticeQueueEntity: RecipientType=usergroup (2) thi
 *   Recipient rong. Schema cu bat Recipient strict khong rong
 *   nen 1 dong nhom nguoi dung that lam 502 ca hop tin, du
 *   normalizeNoticeItems se an dong do (least-privilege).
 *   Rong/null chi hop le khi RecipientType=2; type user/vang
 *   mat ma rong van fail-closed (probe truly-invalid).
 * - NoticeQuery SQL join b.Id=a.NoticeGroupId va select
 *   NoticeGroupId, nhung BFF loc nhom hieu luc chi bang
 *   GroupTag: nhom da xoa mem bi tai dung tag boi nhom moi
 *   thi tin cua nhom cu van hien. Phai doi chieu Id khi co.
 * - AddNoticeGroup chan trung GroupTag zt='1' cung co so;
 *   trung tag hieu luc o BFF la du lieu hong (loc/client mo ho).
 * - Client NoticeCenter: payload inbox thuoc tag khong nam
 *   trong groups / trung tag nhom / text loi BFF chua bidi
 *   dai khong tran tung qua/render nguyen van.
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
  filterNoticeInboxToActiveGroups,
  normalizeNoticeGroups,
  normalizeNoticeItems,
  NoticeItemSchema,
  projectNoticeItemsForClient,
  type NoticeGroup,
  type NoticeItem,
} from '@/lib/notice';
import { noticeCenterErrorText, noticeCenterState } from '@/lib/notice-center';

const group: NoticeGroup = {
  Id: 'g-new',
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
  RecipientType: 1,
  NoticeRange: 2,
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};

describe('dot2798 notice usergroup Recipient rong', () => {
  it('dong RecipientType=2 Recipient rong/null qua schema, bi an o scope', () => {
    for (const recipient of ['', null]) {
      const parsed = NoticeItemSchema.parse({
        ...item,
        Recipient: recipient,
        RecipientType: 2,
        NoticeRange: 10,
      });
      expect(parsed.Recipient).toBe('');
      expect(normalizeNoticeItems([parsed], '000001')).toEqual([]);
    }
  });

  it('Recipient rong/null voi type user hoac vang mat van fail-closed', () => {
    for (const bad of [
      { Recipient: '', RecipientType: 1 },
      { Recipient: null, RecipientType: 1 },
      { Recipient: '' },
      { Recipient: '   ', RecipientType: 2 },
      { Recipient: '000001,', RecipientType: 2 },
    ]) {
      const row: Record<string, unknown> = { ...item, ...bad };
      if (!('RecipientType' in bad)) delete row.RecipientType;
      expect(NoticeItemSchema.safeParse(row).success).toBe(false);
    }
  });
});

describe('dot2798 notice loc nhom hieu luc theo NoticeGroupId', () => {
  it('tag tai dung: tin nhom cu (Id khac) bi an, tin nhom moi qua', () => {
    const oldRow = { ...item, NoticeGroupId: 'g-deleted', Title: 'Nhom cu' };
    const newRow = { ...item, NoticeGroupId: 'g-new', Title: 'Nhom moi' };
    const legacyRow = { ...item, Title: 'Khong co Id' };
    const mismatchRow = {
      ...item,
      NoticeGroupId: 'g-new',
      GroupTag: 'ZKNotice99',
      Title: 'Lech tag',
    };
    const rows = [oldRow, newRow, legacyRow, mismatchRow] as NoticeItem[];
    expect(filterNoticeInboxToActiveGroups(rows, [group]).map((r) => r.Title)).toEqual([
      'Nhom moi',
      'Khong co Id',
    ]);
    // NoticeGroupId giu o dong server de loc, khong ra client.
    const parsed = NoticeItemSchema.parse({ ...item, NoticeGroupId: 'g-new' });
    expect(parsed.NoticeGroupId).toBe('g-new');
    expect(projectNoticeItemsForClient([parsed])[0]).not.toHaveProperty('NoticeGroupId');
    expect(NoticeItemSchema.safeParse({ ...item, NoticeGroupId: 'g new' }).success).toBe(false);
  });

  it('trung GroupTag hieu luc -> throw; tag trung voi nhom da xoa thi hop le', () => {
    expect(() =>
      normalizeNoticeGroups([group, { ...group, Id: 'g-other' }], 'org-1'),
    ).toThrow(/trùng|GroupTag/);
    expect(
      normalizeNoticeGroups(
        [group, { ...group, Id: 'g-deleted', zt: '0' }],
        'org-1',
      ),
    ).toEqual([group]);
  });
});

describe('dot2798 notice client center chot payload + loi', () => {
  const payload = {
    ok: true,
    groups: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom dang dung',
        GroupDesc: null,
        DefaultTitle: null,
        AppId: 'MRQC',
      },
    ],
    inbox: [
      {
        GroupTag: 'ZKNotice01',
        GroupName: 'Nhom dang dung',
        Title: 'Tieu de',
        Content: 'Noi dung',
        SendFrom: '000000',
        SendFromName: null,
        CreateTime: '2023-11-30 21:33:46.497',
      },
    ],
    groupCount: 1,
    inboxCount: 1,
    inboxTruncated: false,
    groupAppIds: ['MRQC'],
  };

  it('inbox thuoc tag ngoai groups / trung tag nhom -> null', () => {
    expect(noticeCenterState(payload)).not.toBeNull();
    expect(
      noticeCenterState({
        ...payload,
        inbox: [{ ...payload.inbox[0], GroupTag: 'ZKNoticeDeleted' }],
      }),
    ).toBeNull();
    expect(
      noticeCenterState({
        ...payload,
        groups: [payload.groups[0], { ...payload.groups[0] }],
        groupCount: 2,
      }),
    ).toBeNull();
    // Hop tin rong + khong nhom la trang thai trung thuc.
    expect(
      noticeCenterState({
        ...payload,
        groups: [],
        inbox: [],
        groupCount: 0,
        inboxCount: 0,
        groupAppIds: [],
      }),
    ).not.toBeNull();
  });

  it('text loi BFF sanitize bidi/dieu khien + cat tran 500', () => {
    expect(noticeCenterErrorText({ error: '  Loi\u202e gia\u0007  ' })).toBe('Loi gia');
    const long = noticeCenterErrorText({ error: 'x'.repeat(900) });
    expect(long.length).toBeLessThanOrEqual(501);
    expect(noticeCenterErrorText({ error: '\u200b' })).toBe(
      'Không tải được thông báo hệ thống',
    );
    expect(noticeCenterErrorText(null)).toBe('Không tải được thông báo hệ thống');
    expect(noticeCenterErrorText({ error: 123 })).toBe(
      'Không tải được thông báo hệ thống',
    );
  });
});
