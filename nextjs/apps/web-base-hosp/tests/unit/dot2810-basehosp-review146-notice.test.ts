import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2810 review146 slice3 (Notice X-16/A081/A114/A115, residual
 * hub-auth/2-session sau dot-2804). Planning/Review (senior tu
 * approve): doi chieu NoticeHub.cs (khoa orgId:usercode, Q("user")
 * la usercode), NoticeController.SendNoticeToUser (FindUser theo
 * usercode), OperatorModel (userId va userCode la hai field khac
 * nhau), Msg_NoticeGroup/Queue.OrganizeId la co so cap tren.
 * Defect: (1) GET/negotiate thieu userCode thi fallback userId —
 * khoa hub/hop tin phantom, UI bao connected ma FindUser khong
 * bao gio khop, hop tin loc theo ma khong phai nguoi nhan;
 * (2) GET doc nhom/hop tin theo organizeId hien tai trong khi
 * negotiate/send theo topOrganizeId — cung mot tinh nang hai
 * pham vi co so, 2 phien khong chung scope; (3) negotiate fetch
 * theo redirect (identity user/orgid trong query lo sang dich
 * redirect, token hub la duoc chap nhan) va doc JSON khong tran
 * truoc khi parseNegotiateResponse kiem token; (4) response hop
 * tin (noi dung co the chua thong tin benh an) + connectionToken
 * khong co Cache-Control no-store khi applySessionCookie khong
 * gan cookie (throttle). Probe truly-invalid, khong gui notice
 * that, khong whitespace quanh ma that.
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
  getOrAdoptSession: vi.fn(async () =>
    mocks.operator.current ? { operator: mocks.operator.current } : null,
  ),
  // Khong gan cookie/no-store o day: route phai tu no-store.
  applySessionCookie: (_req: unknown, _resolution: unknown, res: unknown) => res,
}));

import { GET, POST } from '@/app/api/thong-bao/route';
import type { NoticeGroup, NoticeItem } from '@/lib/notice';
import {
  isVerifiedNoticeTarget,
  parseNegotiateResponseText,
  toNoticeRealtimeMessage,
} from '@/lib/notice-realtime';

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
  NoticeId: 'nid-a',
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

function getReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    headers: { cookie: 'session=gia-lap' },
  });
}
function postReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    method: 'POST',
    // dot-2816: negotiate chi nhan JSON {}.
    headers: { cookie: 'session=gia-lap', 'content-type': 'application/json' },
    body: '{}',
  });
}
const negotiateOk = {
  connectionToken: 'tok-test',
  availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
};
function fetchOk(body: unknown = negotiateOk) {
  const text = JSON.stringify(body);
  return vi.fn(async (...args: unknown[]) => {
    void args;
    return {
      ok: true,
      status: 200,
      headers: { get: () => String(text.length) },
      text: async () => text,
      json: async () => body,
    };
  });
}

beforeEach(() => {
  mocks.post.mockReset();
  mocks.operator.current = null;
  mocks.post.mockImplementation(async (path: string) =>
    path.endsWith('GetNoticeGroup') ? [group] : [item],
  );
  vi.unstubAllGlobals();
});

describe('dot2810 notice identity session + pham vi co so', () => {
  it('thieu userCode (chi co userId): GET/negotiate 403 NO_USER, 0 upstream/fetch', async () => {
    const fetchMock = fetchOk();
    vi.stubGlobal('fetch', fetchMock);
    mocks.operator.current = { ...sessionA, userCode: null };
    const get = await GET(getReq());
    expect(get.status).toBe(403);
    expect(((await get.json()) as { kind: string }).kind).toBe('NO_USER');
    const post = await POST(postReq());
    expect(post.status).toBe(403);
    expect(((await post.json()) as { kind: string }).kind).toBe('NO_USER');
    expect(mocks.post).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('GET cung pham vi topOrganizeId nhu negotiate/send khi top khac organize', async () => {
    mocks.operator.current = { ...sessionA, organizeId: 'org-sub', topOrganizeId: 'org-1' };
    const res = await GET(getReq());
    expect(res.status).toBe(200);
    const envelopes = mocks.post.mock.calls.map(
      (c) => (c[1] as { OrganizeId: string }).OrganizeId,
    );
    expect(envelopes).toEqual(['org-1', 'org-1']);
    const body = (await res.json()) as { inbox: Array<{ Title: string }> };
    expect(body.inbox.map((r) => r.Title)).toEqual(['Cua A']);
  });

  it('response hop tin + negotiate no-store ke ca khi khong gan cookie phien', async () => {
    vi.stubGlobal('fetch', fetchOk());
    mocks.operator.current = sessionA;
    const get = await GET(getReq());
    expect(get.status).toBe(200);
    expect(get.headers.get('cache-control')).toContain('no-store');
    const post = await POST(postReq());
    expect(post.status).toBe(200);
    expect(post.headers.get('cache-control')).toContain('no-store');
  });
});

describe('dot2810 negotiate upstream fail-closed', () => {
  it('khong theo redirect + body negotiate vuot tran la 502, khong cap token', async () => {
    const fetchMock = fetchOk();
    vi.stubGlobal('fetch', fetchMock);
    mocks.operator.current = sessionA;
    const ok = await POST(postReq());
    expect(ok.status).toBe(200);
    const init = fetchMock.mock.calls[0][1] as { redirect?: string };
    expect(init.redirect).toBe('error');

    const huge = JSON.stringify({ ...negotiateOk, pad: 'x'.repeat(70_000) });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => huge,
        json: async () => JSON.parse(huge) as unknown,
      })),
    );
    const bad = await POST(postReq());
    expect(bad.status).toBe(502);
    expect(((await bad.json()) as { ok: boolean }).ok).toBe(false);
  });

  it('parseNegotiateResponseText: JSON hong/tran -> nem, hop le -> token', () => {
    expect(parseNegotiateResponseText(JSON.stringify(negotiateOk)).connectionToken).toBe(
      'tok-test',
    );
    expect(() => parseNegotiateResponseText('{hong')).toThrow();
    expect(() => parseNegotiateResponseText('x'.repeat(70_000))).toThrow();
    expect(() => parseNegotiateResponseText('null')).toThrow();
  });

  it('evidence: broadcast sanitize bidi/an + nhan chua xac thuc, sendToUser verified', () => {
    const forged = toNoticeRealtimeMessage({
      type: 1,
      target: 'addNewMessageToPage',
      arguments: ['He\u200bthong', 'Noi dung \u202egia mao'],
    });
    expect(forged?.text).not.toContain('\u202e');
    expect(forged?.text).not.toContain('\u200b');
    expect(isVerifiedNoticeTarget(forged?.target ?? '')).toBe(false);
    expect(isVerifiedNoticeTarget('sendToUser')).toBe(true);
  });
});
