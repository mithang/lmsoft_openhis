import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2816 review147 slice4 (Notice X-16/A081/A114/A115, residual
 * hub-auth/2-session sau dot-2810). Planning/Review (senior tu
 * approve): doi chieu NoticeHub.cs (hub khong auth, khoa
 * orgId:usercode, method broadcast ai noi cung goi duoc),
 * NoticeController.SendNoticeToUser ([DefaultAuthorize] token
 * dich vu, FindUser), duong gui dot-2686 (content-type JSON
 * chong simple-request), sanitize loi dot-2681/2798, timeout
 * negotiate dot-2686. Defect con sot phia BFF/client:
 * (1) POST negotiate nhan moi content-type/body (simple-request
 * text/plain + body khai user/orgid bi bo qua lang) va khong
 * rate-limit — phien da dang nhap hammer mint connectionToken
 * upstream khong tran; (2) POST gui khong doi danh tinh nguoi
 * gui (thieu userCode van gui bang token dich vu, khong truy
 * vet/rate theo nguoi gui) va khong rate-limit — spam toi 500
 * nguoi nhan/lan khong tran; (3) NoticeSendForm render
 * detail/error nguyen van khong sanitize/tran (duong center/
 * realtime da va), fetch center/send khong timeout (loading/
 * busy treo vo han, khong nut thu lai), ack/negotiate client
 * r.json() khong tran truoc parse. Probe truly-invalid, khong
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

import { POST as negotiatePost } from '@/app/api/thong-bao/route';
import { POST as sendPost } from '@/app/api/hosp/notice/route';
import {
  noticeSendErrorText,
  parseNoticeJsonText,
  NOTICE_CLIENT_TIMEOUT_MS,
  NOTICE_NEGOTIATE_RESPONSE_MAX_LENGTH,
  NOTICE_SEND_RESPONSE_MAX_LENGTH,
} from '@/lib/notice-client';
import {
  createNoticeRateLimiter,
  NOTICE_NEGOTIATE_RATE_MAX,
  NOTICE_SEND_RATE_MAX,
} from '@/lib/notice-realtime';

const negotiateOk = {
  connectionToken: 'tok-test',
  availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
};

function stubHubFetch() {
  const text = JSON.stringify(negotiateOk);
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    headers: { get: () => String(text.length) },
    text: async () => text,
    json: async () => negotiateOk,
  }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function negotiateReq(init: { contentType?: string; body?: string } = {}): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/thong-bao', {
    method: 'POST',
    headers: {
      cookie: 'session=gia-lap',
      ...(init.contentType ? { 'content-type': init.contentType } : {}),
    },
    body: init.body,
  });
}

function sendReq(): NextRequest {
  return new NextRequest('http://127.0.0.1:3533/api/hosp/notice', {
    method: 'POST',
    headers: { cookie: 'session=gia-lap', 'content-type': 'application/json' },
    // Ma nguoi nhan gia lap khong ton tai (truly-invalid neu lot
    // upstream that); o day upstream da mock, khong gui that.
    body: JSON.stringify({ user: 'ZZFAKE-NOT-EXIST', message: 'ZZFAKE probe' }),
  });
}

function session(userCode: string) {
  return { userId: `u-${userCode}`, userCode, organizeId: 'org-1', topOrganizeId: 'org-1' };
}

beforeEach(() => {
  vi.unstubAllGlobals();
  mocks.post.mockReset();
  mocks.sendNoticeToUser.mockClear();
  mocks.operator.current = session('000001');
});

describe('dot-2816 negotiate BFF fail-closed + rate', () => {
  it('simple-request text/plain / thieu content-type -> 415, 0 upstream', async () => {
    const fetchMock = stubHubFetch();
    for (const req of [
      negotiateReq({ contentType: 'text/plain;charset=UTF-8', body: '{}' }),
      negotiateReq({ body: '{}' }),
      negotiateReq(),
    ]) {
      const res = await negotiatePost(req);
      expect(res.status).toBe(415);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('body khai identity/field la/hong -> 400, 0 upstream; {} hop le 200', async () => {
    const fetchMock = stubHubFetch();
    for (const body of [
      JSON.stringify({ user: 'ZZFAKE-NOT-EXIST', orgid: 'org-evil' }),
      JSON.stringify({ appId: 'evil' }),
      '[]',
      'khong-phai-json',
      JSON.stringify({ pad: 'x'.repeat(2048) }),
    ]) {
      const res = await negotiatePost(
        negotiateReq({ contentType: 'application/json', body }),
      );
      expect([400, 413]).toContain(res.status);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    const ok = await negotiatePost(
      negotiateReq({ contentType: 'application/json; charset=utf-8', body: '{}' }),
    );
    expect(ok.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rate-limit theo org:user — vuot tran 429 Retry-After, 0 upstream them', async () => {
    const fetchMock = stubHubFetch();
    mocks.operator.current = session('ZZRATE-NEGOTIATE');
    for (let i = 0; i < NOTICE_NEGOTIATE_RATE_MAX; i += 1) {
      const res = await negotiatePost(
        negotiateReq({ contentType: 'application/json', body: '{}' }),
      );
      expect(res.status).toBe(200);
    }
    const limited = await negotiatePost(
      negotiateReq({ contentType: 'application/json', body: '{}' }),
    );
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(((await limited.json()) as { kind?: string }).kind).toBe('RATE_LIMITED');
    expect(fetchMock).toHaveBeenCalledTimes(NOTICE_NEGOTIATE_RATE_MAX);
    // Nguoi dung khac cung org khong bi khoa theo.
    mocks.operator.current = session('ZZRATE-OTHER');
    const other = await negotiatePost(
      negotiateReq({ contentType: 'application/json', body: '{}' }),
    );
    expect(other.status).toBe(200);
  });
});

describe('dot-2816 gui BFF danh tinh nguoi gui + rate', () => {
  it('thieu/hong userCode -> 403 fail-closed, 0 gui upstream', async () => {
    for (const operator of [
      { userId: 'u-x', organizeId: 'org-1', topOrganizeId: 'org-1' },
      { userId: 'u-x', userCode: 'a:b', organizeId: 'org-1', topOrganizeId: 'org-1' },
      { userId: 'u-x', userCode: '   ', organizeId: 'org-1', topOrganizeId: 'org-1' },
    ]) {
      mocks.operator.current = operator;
      const res = await sendPost(sendReq());
      expect(res.status).toBe(403);
    }
    expect(mocks.sendNoticeToUser).not.toHaveBeenCalled();
  });

  it('rate-limit theo org:nguoi-gui — vuot tran 429, 0 gui them', async () => {
    mocks.operator.current = session('ZZRATE-SEND');
    for (let i = 0; i < NOTICE_SEND_RATE_MAX; i += 1) {
      const res = await sendPost(sendReq());
      expect(res.status).toBe(200);
    }
    const limited = await sendPost(sendReq());
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(mocks.sendNoticeToUser).toHaveBeenCalledTimes(NOTICE_SEND_RATE_MAX);
  });
});

describe('dot-2816 rate limiter thuan', () => {
  it('cua so co dinh, reset sau cua so, key/now hong fail-closed', () => {
    const limiter = createNoticeRateLimiter({ max: 2, windowMs: 60_000 });
    expect(limiter.check('org:user', 1_000).allowed).toBe(true);
    expect(limiter.check('org:user', 2_000).allowed).toBe(true);
    const denied = limiter.check('org:user', 3_000);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterMs).toBe(58_000);
    expect(limiter.check('org:other', 3_000).allowed).toBe(true);
    expect(limiter.check('org:user', 61_000).allowed).toBe(true);
    expect(limiter.check('', 61_000).allowed).toBe(false);
    expect(limiter.check('org:user', Number.NaN).allowed).toBe(false);
    // Dong ho lui khong mo khoa som.
    const limiter2 = createNoticeRateLimiter({ max: 1, windowMs: 60_000 });
    expect(limiter2.check('k', 100_000).allowed).toBe(true);
    expect(limiter2.check('k', 50_000).allowed).toBe(false);
  });
});

describe('dot-2816 client sanitize/tran/timeout', () => {
  it('parseNoticeJsonText chan body vuot tran/JSON hong truoc parse', () => {
    expect(parseNoticeJsonText('{"ok":true}', 1024)).toEqual({ ok: true });
    expect(parseNoticeJsonText('x'.repeat(1025), 1024)).toBeNull();
    expect(parseNoticeJsonText('khong-phai-json', 1024)).toBeNull();
    expect(NOTICE_NEGOTIATE_RESPONSE_MAX_LENGTH).toBeLessThanOrEqual(65_536);
    expect(NOTICE_SEND_RESPONSE_MAX_LENGTH).toBeLessThanOrEqual(65_536);
    expect(NOTICE_CLIENT_TIMEOUT_MS).toBeGreaterThan(0);
  });

  it('noticeSendErrorText sanitize bidi/dieu khien + cat 500, khong echo payload la', () => {
    const evil = `Loi\u202e gia\u0007 ${'x'.repeat(1000)}`;
    const text = noticeSendErrorText({ detail: evil }, 502);
    expect(text).not.toContain('\u202e');
    expect(text).not.toContain('\u0007');
    expect(text.length).toBeLessThanOrEqual(501);
    expect(noticeSendErrorText({ error: { nested: true } }, 500)).toBe(
      'Gửi thất bại (HTTP 500)',
    );
    expect(noticeSendErrorText(null, 429)).toBe('Gửi thất bại (HTTP 429)');
    expect(noticeSendErrorText({ error: '  \u200b ' }, 400)).toBe(
      'Gửi thất bại (HTTP 400)',
    );
  });

  it('component dung duong da chot (khoa tinh, khong render nguyen van)', () => {
    const realtime = readFileSync('src/components/NoticeRealtime.tsx', 'utf8');
    expect(realtime).toContain("'content-type': 'application/json'");
    expect(realtime).toContain('parseNoticeJsonText');
    expect(realtime).not.toContain('r.json()');
    const sendForm = readFileSync('src/components/NoticeSendForm.tsx', 'utf8');
    expect(sendForm).toContain('noticeSendErrorText');
    expect(sendForm).toContain('parseNoticeJsonText');
    expect(sendForm).toContain('NOTICE_CLIENT_TIMEOUT_MS');
    expect(sendForm).not.toContain('r.json()');
    expect(sendForm).not.toContain('detail?.trim()');
    const center = readFileSync('src/components/NoticeCenter.tsx', 'utf8');
    expect(center).toContain('NOTICE_CLIENT_TIMEOUT_MS');
    expect(center).toContain('AbortController');
  });
});
