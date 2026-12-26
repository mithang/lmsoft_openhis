import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2821 review148 slice3 (Notice X-16/A081/A114/A115, residual
 * hub-auth/2-session sau dot-2816). Planning/Review (senior tu
 * approve): doi chieu menu echo userCode dot-2803 + bfcache
 * pageshow persisted dot-2809 (DynamicMenuNav), rate-limit
 * negotiate/gui dot-2816, identity session canonical dot-2810/
 * 2816. Defect con sot phia BFF/client: (1) GET doc nhom/hop tin
 * khong rate-limit (moi hit 2 upstream MsgQueue) trong khi
 * negotiate/gui da co tran; (2) GET khong echo user/orgId va ack
 * gui khong echo sender — doi tai khoan o tab khac thi trang cu
 * hien hop tin/ack cua phien moi duoi header tai khoan cu, khong
 * phat hien lech danh tinh nhu menu; (3) 3 component Notice*
 * khong xu ly bfcache: back/forward khoi phuc trang sau khi dang
 * xuat/dang nhap tai khoan khac van giu hop tin + tin realtime +
 * ban nhap gui cua phien cu, socket cu van noi danh tinh cu.
 * Probe truly-invalid (ZZFAKE-NOT-EXIST, upstream mock), khong
 * gui notice that, khong whitespace quanh ma that.
 */

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  sendNoticeToUser: vi.fn(async () => undefined),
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
vi.mock('@/lib/hosp-api', () => ({
  sendNoticeToUser: mocks.sendNoticeToUser,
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
  applySessionCookie: (_req: unknown, _resolution: unknown, res: unknown) => res,
}));

import { GET } from '@/app/api/thong-bao/route';
import { POST as sendPost } from '@/app/api/hosp/notice/route';
import { noticeCenterState } from '@/lib/notice-center';
import * as noticeClient from '@/lib/notice-client';
import * as noticeRealtime from '@/lib/notice-realtime';
import type { NoticeGroup, NoticeItem } from '@/lib/notice';

const group: NoticeGroup = {
  Id: 'g-zzfake',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom ZZFAKE',
  GroupDesc: null,
  GroupYwlx: 0,
  NoticeRange: 2,
  DefaultTitle: null,
  AppId: 'MRQC',
  OrganizeId: 'ZZFAKE-ORG',
  CreateTime: '2023-11-30 21:33:46.497',
  zt: '1',
};
const item: NoticeItem = {
  Id: null,
  NoticeId: 'nid-zzfake',
  GroupTag: 'ZKNotice01',
  GroupName: 'Nhom ZZFAKE',
  Title: 'ZZFAKE',
  Content: 'Noi dung ZZFAKE',
  SendFrom: 'ZZFAKE-SENDER',
  SendFromName: null,
  Recipient: 'ZZFAKE-A',
  NoticeStu: 1,
  RecipientType: 1,
  NoticeRange: 2,
  NoticeGroupId: 'g-zzfake',
  AppId: null,
  CreateTime: '2023-11-30 21:33:46.497',
  zt: null,
};
const sessionA = {
  userId: 'u-zzfake-a',
  userCode: 'ZZFAKE-A',
  userName: 'ZZFAKE A',
  organizeId: 'ZZFAKE-ORG',
  topOrganizeId: 'ZZFAKE-ORG',
};

function getReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    headers: { cookie: 'session=gia-lap' },
  });
}

const centerPayload = {
  ok: true,
  groups: [{ GroupTag: 'ZKNotice01', GroupName: 'Nhom ZZFAKE', AppId: 'MRQC' }],
  inbox: [],
  groupCount: 1,
  inboxCount: 0,
  inboxTruncated: false,
  groupAppIds: ['MRQC'],
};

beforeEach(() => {
  mocks.post.mockReset();
  mocks.sendNoticeToUser.mockClear();
  mocks.operator.current = { ...sessionA };
  mocks.post.mockImplementation(async (path: string) =>
    path.endsWith('GetNoticeGroup') ? [group] : [item],
  );
});

describe('dot2821 notice read rate-limit + identity echo + bfcache', () => {
  it('GET echo user/orgId canonical va noticeCenterState giu echo', async () => {
    const res = await GET(getReq());
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.user).toBe('ZZFAKE-A');
    expect(json.orgId).toBe('ZZFAKE-ORG');
    const state = noticeCenterState(json) as unknown as Record<string, unknown> | null;
    expect(state?.user).toBe('ZZFAKE-A');
    expect(state?.orgId).toBe('ZZFAKE-ORG');
  });

  it('echo lech spec (colon/trang/sai kieu) fail-closed; thieu echo van hop le', () => {
    expect(noticeCenterState(centerPayload)).not.toBeNull();
    expect(noticeCenterState({ ...centerPayload, user: 'ZZFAKE-A', orgId: 'ZZFAKE-ORG' })).not.toBeNull();
    expect(noticeCenterState({ ...centerPayload, user: 'a:b', orgId: 'ZZFAKE-ORG' })).toBeNull();
    expect(noticeCenterState({ ...centerPayload, user: ' ZZFAKE-A', orgId: 'ZZFAKE-ORG' })).toBeNull();
    expect(noticeCenterState({ ...centerPayload, user: 'ZZFAKE-A', orgId: 123 })).toBeNull();
    expect(noticeCenterState({ ...centerPayload, user: 'ZZFAKE-A' })).toBeNull();
  });

  it('GET rate-limit theo org:user: vuot tran 429 khong upstream, nguoi khac khong bi khoa', async () => {
    const max =
      (noticeRealtime as Record<string, unknown>).NOTICE_READ_RATE_MAX as number | undefined;
    expect(max).toBe(60);
    const limit = max ?? 60;
    // User rieng de khong tru quota cua test echo truoc do.
    mocks.operator.current = { ...sessionA, userCode: 'ZZFAKE-RATE' };
    for (let i = 0; i < limit; i += 1) {
      const res = await GET(getReq());
      expect(res.status).toBe(200);
    }
    const upstreamBefore = mocks.post.mock.calls.length;
    const limited = await GET(getReq());
    expect(limited.status).toBe(429);
    expect(((await limited.json()) as { kind: string }).kind).toBe('RATE_LIMITED');
    expect(limited.headers.get('Retry-After')).toBeTruthy();
    expect(limited.headers.get('Cache-Control')).toContain('no-store');
    expect(mocks.post.mock.calls.length).toBe(upstreamBefore);
    mocks.operator.current = { ...sessionA, userCode: 'ZZFAKE-B' };
    const other = await GET(getReq());
    expect(other.status).toBe(200);
  });

  it('ack gui echo sender va helper doc sender fail-closed', async () => {
    const res = await sendPost(
      new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
        method: 'POST',
        headers: { cookie: 'session=gia-lap', 'content-type': 'application/json' },
        body: JSON.stringify({ user: 'ZZFAKE-NOT-EXIST', message: 'ZZFAKE probe' }),
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data?: Record<string, unknown> };
    expect(json.data?.sender).toBe('ZZFAKE-A');
    const ackSender = (noticeClient as Record<string, unknown>).noticeSendAckSender as
      | ((j: unknown) => string | null)
      | undefined;
    expect(typeof ackSender).toBe('function');
    expect(ackSender?.(json)).toBe('ZZFAKE-A');
    expect(ackSender?.({ ok: true, data: { recipientCount: 1 } })).toBeNull();
    expect(ackSender?.({ ok: true, data: { recipientCount: 1, sender: 'a:b' } })).toBeNull();
    expect(ackSender?.({ ok: false, data: { sender: 'ZZFAKE-A' } })).toBeNull();
  });

  it('identity mismatch: NFC tuong duong khong lech, lech/thieu actual la lech, expected rong khong kiem', () => {
    const mismatch = (noticeClient as Record<string, unknown>).noticeIdentityMismatch as
      | ((expected: unknown, actual: unknown) => boolean)
      | undefined;
    expect(typeof mismatch).toBe('function');
    expect(mismatch?.('ZZFAKE-A', 'ZZFAKE-A')).toBe(false);
    expect(mismatch?.('ZZFAKE-A', 'ZZFAKE-B')).toBe(true);
    expect(mismatch?.('ZZFAKE-A', '')).toBe(true);
    expect(mismatch?.('ZZFAKE-A', null)).toBe(true);
    expect(mismatch?.('', 'ZZFAKE-B')).toBe(false);
    expect(mismatch?.(null, 'ZZFAKE-B')).toBe(false);
    // NFD vs NFC cua cung mot ma khong phai doi tai khoan.
    expect(mismatch?.('ZZFAKE-É', 'ZZFAKE-É')).toBe(false);
  });

  it('reload guard chong vong lap khi danh tinh lech lien tuc', () => {
    const decide = (noticeClient as Record<string, unknown>).noticeIdentityReloadAllowed as
      | ((lastReloadMs: unknown, nowMs: unknown) => boolean)
      | undefined;
    expect(typeof decide).toBe('function');
    expect(decide?.(null, 100_000)).toBe(true);
    expect(decide?.(95_000, 100_000)).toBe(false);
    expect(decide?.(80_000, 100_000)).toBe(true);
    expect(decide?.(100_000, Number.NaN)).toBe(false);
  });

  it('component/page khoa tinh: expectedUserCode + bfcache reset ca 3 component', () => {
    const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
    const page = read('../../src/app/thong-bao/page.tsx');
    const center = read('../../src/components/NoticeCenter.tsx');
    const realtime = read('../../src/components/NoticeRealtime.tsx');
    const sendForm = read('../../src/components/NoticeSendForm.tsx');
    expect(page).toContain('expectedUserCode');
    for (const src of [center, realtime, sendForm]) {
      expect(src).toContain('expectedUserCode');
      expect(src).toContain('pageshow');
      expect(src).toContain('persisted');
    }
    // Center xoa hop tin cu truoc khi tai lai; realtime xoa tin
    // cu + noi lai; form xoa ban nhap/ket qua phien cu.
    expect(center).toContain('setRes(null)');
    expect(center).toContain('noticeIdentityMismatch');
    expect(realtime).toContain('setRows([])');
    expect(realtime).toContain('noticeIdentityMismatch');
    expect(sendForm).toContain("setMessage('')");
    expect(sendForm).toContain('noticeIdentityMismatch');
  });
});
