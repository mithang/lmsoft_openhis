import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-160 — JWT dịch vụ trang chủ: ưu tiên tài khoản svc-nextjs qua
 * AuthCenter GetUserToken (caller His.NextJS), chưa cấu hình SVC_NEXTJS_ACCOUNT
 * thì fallback GetAppToken His.NextJS -> HIS.BaseAPI. Mock fetch, không gọi
 * backend thật, không đăng nhập.
 */
const fakeJwt = () => {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b64({ alg: 'none' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
};
const jsonRes = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

async function freshToken(fetchMock: ReturnType<typeof vi.fn>) {
  vi.resetModules();
  process.env.AUTHCENTER_URL = 'http://127.0.0.1:8015';
  vi.stubGlobal('fetch', fetchMock);
  return import('@/lib/user-token');
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.SVC_NEXTJS_ACCOUNT;
  delete process.env.AUTHCENTER_URL;
});

describe('getServiceToken dot-160', () => {
  it('có SVC_NEXTJS_ACCOUNT -> GetUserToken caller His.NextJS, cache không gọi lại', async () => {
    process.env.SVC_NEXTJS_ACCOUNT = 'svc-nextjs';
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fetchMock = vi.fn(async (url: string, init?: { body?: string }) => {
      calls.push({ url: String(url), body: JSON.parse(init?.body ?? '{}') });
      return jsonRes({ code: 10000, msg: '', data: { Token: fakeJwt() } });
    });
    const { getServiceToken } = await freshToken(fetchMock);
    const t1 = await getServiceToken('org-1');
    const t2 = await getServiceToken('org-1');
    expect(t1).toBe(t2);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('/api/Auth/GetUserToken');
    expect(calls[0].body.AppId).toBe('His.NextJS');
    expect((calls[0].body.Data as Record<string, unknown>).Account).toBe('svc-nextjs');
    expect((calls[0].body.Data as Record<string, unknown>).KeyLicense).toBe('HIS.BaseAPI');
  });

  it('chưa cấu hình SVC_NEXTJS_ACCOUNT -> fallback GetAppToken His.NextJS -> HIS.BaseAPI', async () => {
    delete process.env.SVC_NEXTJS_ACCOUNT;
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fetchMock = vi.fn(async (url: string, init?: { body?: string }) => {
      calls.push({ url: String(url), body: JSON.parse(init?.body ?? '{}') });
      return jsonRes({ code: 10000, msg: '', data: { Token: fakeJwt() } });
    });
    const { getServiceToken } = await freshToken(fetchMock);
    await getServiceToken('org-1');
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('/api/Auth/GetAppToken');
    expect(calls[0].body).toEqual({ AppId: 'His.NextJS', Data: 'HIS.BaseAPI' });
  });
});
