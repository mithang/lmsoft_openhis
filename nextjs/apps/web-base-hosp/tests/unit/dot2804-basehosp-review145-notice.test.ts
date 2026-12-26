import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2804 review145 slice3 (Notice X-16/A081/A114/A115, residual
 * hub-auth/2-session sau dot-2791/2798). Planning/Review (senior
 * tu approve): doi chieu MsgNoticeRangeEnum goc (BaseEnum.cs:
 * None=0 "Khong gioi han", Org=1 "Toan vien", User=2 "Nguoi dung
 * chi dinh") + MsgNoticeQueueEntity.Recipient [Required] la danh
 * sach ma nhan tuong minh, AddNotice copy NoticeRange tu nhom.
 * Range 0 la pham vi nhom mac dinh/khong gioi han, khong phai
 * lenh phat cho moi nguoi: BFF dot-2791 cho range 0 qua mat
 * Recipient nen tin ghi ro nguoi nhan B (noi dung MRQC chua
 * thong tin benh an) hien o hop tin cua A. Chi Org=1 moi bypass
 * Recipient. Kem: GET /api/thong-bao chua canonical org session
 * nhu negotiate/send (org NFD lech khoa/502, org chua ":" van
 * goi upstream); dong trung NoticeId/Id (join/split copy) hien
 * trung + dem trung inboxCount; NoticeGroupId co mat nhung
 * trang (SQL select tuong minh, vang mat moi la legacy) van
 * fallback GroupTag keo tin nhom da xoa/tai dung tag hien lai.
 * 2-session gia lap o route: identity chi tu session (client
 * khai user/orgid khac bi bo qua), cookie gia (guard null) 401
 * va 0 upstream/fetch. Broadcast hub khong auth giu nhan chua
 * xac thuc: chi sendToUser verified.
 */

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  operator: { current: null as Record<string, unknown> | null },
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    post(...args: unknown[]) {
      return mocks.post(...args);
    }
  },
  ApiError: class extends Error {
    code?: number;
  },
}));
vi.mock('@/lib/env', () => ({
  manageApiUrl: () => 'http://127.0.0.1:8016',
  hospApiUrl: () => 'http://127.0.0.1:5333',
  // dot-2833: hub ticket staged null trong test cu.
  identitySigningSecret: () => null,
  productionIdentitySecretError: () => null,
}));
vi.mock('@/lib/manage-api', () => ({
  getAppToken: vi.fn(async () => 'token-test'),
  manageEnvelope: (data: unknown, organizeId: string) => ({ Data: data, OrganizeId: organizeId }),
  typedRows: (schema: unknown) => schema,
}));
vi.mock('@/lib/catalog', async () => {
  const { NextResponse } = await import('next/server');
  return {
    catalogUnauthorized: () =>
      NextResponse.json({ ok: false, error: 'Phien dang nhap khong hop le' }, { status: 401 }),
  };
});
vi.mock('@/lib/session-adopt', () => ({
  // Gia lap guard: cookie gia/khong session -> null (401 o route),
  // session hop le -> operator cua dung phien do.
  getOrAdoptSession: vi.fn(async () =>
    mocks.operator.current ? { operator: mocks.operator.current } : null,
  ),
  applySessionCookie: (_req: unknown, _resolution: unknown, res: unknown) => res,
}));

import { GET, POST } from '@/app/api/thong-bao/route';
import {
  filterNoticeInboxToActiveGroups,
  normalizeNoticeItems,
  type NoticeGroup,
  type NoticeItem,
} from '@/lib/notice';
import { isVerifiedNoticeTarget, toNoticeRealtimeMessage } from '@/lib/notice-realtime';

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
  Title: 'Cua A',
  Content: 'Noi dung',
  SendFrom: '000000',
  SendFromName: null,
  Recipient: '000001',
  NoticeStu: 1,
  RecipientType: 1,
  NoticeRange: 2,
  NoticeGroupId: 'g-new',
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};
const sessionA = {
  userId: 'u-a',
  userCode: '000001',
  userName: 'Nguoi A',
  organizeId: 'org-1',
  topOrganizeId: 'org-1',
};
const sessionB = { ...sessionA, userId: 'u-b', userCode: '000002', userName: 'Nguoi B' };

const inboxRows: NoticeItem[] = [
  { ...item, NoticeId: 'nid-a', Title: 'Cua A' },
  // Trung NoticeId (join/split copy): chi hien/dem mot lan.
  { ...item, NoticeId: 'nid-a', Title: 'Cua A' },
  { ...item, NoticeId: 'nid-b', Recipient: '000002', Title: 'Cua B' },
  { ...item, NoticeId: 'nid-org', Recipient: '000002', NoticeRange: 1, Title: 'Toan vien' },
  // Range None=0 nhung Recipient ghi ro B: khong duoc lo sang A.
  { ...item, NoticeId: 'nid-none', Recipient: '000002', NoticeRange: 0, Title: 'Range0 cua B' },
  { ...item, NoticeId: 'nid-group', Recipient: '', RecipientType: 2, Title: 'Nhom nguoi dung' },
  // NoticeGroupId co mat nhung trang: khong fallback tag.
  { ...item, NoticeId: 'nid-blank-group', NoticeGroupId: '   ', Title: 'Nhom trang' },
];

function getReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    headers: { cookie: 'session=gia-lap' },
  });
}

beforeEach(() => {
  mocks.post.mockReset();
  mocks.operator.current = null;
  mocks.post.mockImplementation(async (path: string) =>
    path.endsWith('GetNoticeGroup') ? [group] : inboxRows,
  );
  vi.unstubAllGlobals();
});

describe('dot2804 notice 2-session hop tin dung nguoi/nhom', () => {
  it('A chi thay tin cua A + toan vien (dedupe NoticeId), B thay tin cua B', async () => {
    mocks.operator.current = sessionA;
    const resA = await GET(getReq());
    expect(resA.status).toBe(200);
    const bodyA = (await resA.json()) as {
      inbox: Array<{ Title: string }>;
      inboxCount: number;
    };
    expect(bodyA.inbox.map((r) => r.Title)).toEqual(['Cua A', 'Toan vien']);
    expect(bodyA.inboxCount).toBe(2);

    mocks.operator.current = sessionB;
    const resB = await GET(getReq());
    expect(resB.status).toBe(200);
    const bodyB = (await resB.json()) as { inbox: Array<{ Title: string }> };
    expect(bodyB.inbox.map((r) => r.Title)).toEqual(['Cua B', 'Toan vien', 'Range0 cua B']);
  });

  it('normalize: range0 khong bypass Recipient, dedupe Id/NoticeId, blank group id an', () => {
    const rows = [
      { ...item, Id: 'q-1', Title: 'Mot' },
      { ...item, Id: 'q-1', Title: 'Mot' },
      { ...item, NoticeId: 'nid-x', Title: 'Hai' },
      { ...item, NoticeId: 'nid-x', Recipient: '000001,000002', Title: 'Hai' },
      { ...item, Recipient: '000002', NoticeRange: 0, Title: 'Range0 cua B' },
      { ...item, Recipient: '000002', NoticeRange: 1, Title: 'Toan vien' },
    ] as NoticeItem[];
    expect(normalizeNoticeItems(rows, '000001').map((r) => r.Title)).toEqual([
      'Mot',
      'Hai',
      'Toan vien',
    ]);
    // Vang NoticeGroupId (legacy) fallback tag; co mat trang thi an.
    const legacy = { ...item, NoticeGroupId: undefined, Title: 'Legacy' };
    const blank = { ...item, NoticeGroupId: '   ', Title: 'Trang' };
    const nullId = { ...item, NoticeGroupId: null, Title: 'Null' };
    expect(
      filterNoticeInboxToActiveGroups([legacy, blank, nullId], [group]).map((r) => r.Title),
    ).toEqual(['Legacy']);
  });

  it('GET org session canonical NFC nhu negotiate; org chua ":" 403 khong upstream', async () => {
    mocks.operator.current = {
      ...sessionA,
      organizeId: 'org-e\u0301',
      topOrganizeId: 'org-e\u0301',
    };
    mocks.post.mockImplementation(async (path: string) =>
      path.endsWith('GetNoticeGroup') ? [{ ...group, OrganizeId: 'org-é' }] : [item],
    );
    const res = await GET(getReq());
    expect(res.status).toBe(200);
    const envelopes = mocks.post.mock.calls.map(
      (c) => (c[1] as { OrganizeId: string }).OrganizeId,
    );
    expect(envelopes).toEqual(['org-é', 'org-é']);

    mocks.post.mockClear();
    mocks.operator.current = { ...sessionA, organizeId: 'org:evil', topOrganizeId: 'org:evil' };
    const bad = await GET(getReq());
    expect(bad.status).toBe(403);
    expect(((await bad.json()) as { kind: string }).kind).toBe('INVALID_ORGANIZE');
    expect(mocks.post).not.toHaveBeenCalled();
  });
});

describe('dot2804 notice hub identity binding + cookie gia', () => {
  it('negotiate identity chi tu session, query khai khac bi bo qua, body khai identity bi chan dot-2816', async () => {
    const fetchMock = vi.fn(async (...args: unknown[]) => {
      void args;
      const body = {
        connectionToken: 'tok-test',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
      };
      return {
        ok: true,
        status: 200,
        // dot-2810: route doc text co tran thay json() khong tran.
        headers: { get: () => null },
        text: async () => JSON.stringify(body),
        json: async () => body,
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    mocks.operator.current = sessionA;
    // dot-2816: body khai identity la lech spec -> 400, 0 upstream;
    // query khai khac van bi bo qua, identity chi tu session.
    const evilBody = await POST(
      new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
        method: 'POST',
        headers: { cookie: 'session=gia-lap', 'content-type': 'application/json' },
        body: JSON.stringify({ user: '000002', orgid: 'org-evil' }),
      }),
    );
    expect(evilBody.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    const res = await POST(
      new NextRequest('http://127.0.0.1:3533/api/thong-bao?user=000002&orgid=org-evil', {
        method: 'POST',
        headers: { cookie: 'session=gia-lap', 'content-type': 'application/json' },
        body: '{}',
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { user: string; orgId: string };
    expect(body.user).toBe('000001');
    expect(body.orgId).toBe('org-1');
    const negotiateUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(negotiateUrl.searchParams.get('user')).toBe('000001');
    expect(negotiateUrl.searchParams.get('orgid')).toBe('org-1');
  });

  it('cookie gia (guard null): GET/POST 401, 0 upstream/fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    mocks.operator.current = null;
    const get = await GET(
      new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
        headers: { cookie: 'session=ZZFAKE-khong-ton-tai' },
      }),
    );
    expect(get.status).toBe(401);
    const post = await POST(
      new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
        method: 'POST',
        headers: { cookie: 'session=ZZFAKE-khong-ton-tai' },
      }),
    );
    expect(post.status).toBe(401);
    expect(mocks.post).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('broadcast hub khong auth giu nhan chua xac thuc, chi sendToUser verified', () => {
    expect(isVerifiedNoticeTarget('sendToUser')).toBe(true);
    for (const target of [
      'showMessage',
      'addNewMessageToPage',
      'addContosoChatMessageToPage',
      'broadcastMessage',
      'addChatMessage',
    ]) {
      expect(isVerifiedNoticeTarget(target), target).toBe(false);
    }
    const forged = toNoticeRealtimeMessage({
      type: 1,
      target: 'addNewMessageToPage',
      arguments: ['He thong', 'Noi dung gia mao'],
    });
    expect(forged?.target).toBe('addNewMessageToPage');
    expect(isVerifiedNoticeTarget(forged?.target ?? '')).toBe(false);
  });
});
