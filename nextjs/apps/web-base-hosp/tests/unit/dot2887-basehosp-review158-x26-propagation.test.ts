import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2887 review158 slice1 X-26 propagation: r157 cờ DB=1 nhưng
 * session flag=None, login SSO/adopt không ép /doi-mat-khau.
 * Gốc BFF: snapshot operator SSO thiếu cờ (absent -> undefined ->
 * JSON bỏ key) được tin nguyên trạng, refresh cùng danh tính ghi
 * đè mất cờ true hiện có, route sso-adopt redirect đích gốc.
 * Fix: merge cờ tường minh (explicit thắng, absent giữ hiện tại,
 * cả hai absent -> false), enrich authoritative
 * BuildLoginStatusOpr (khớp userId, lỗi/thiếu -> undefined),
 * sso-adopt flagged -> /doi-mat-khau, session route trả cờ cả
 * trong user lẫn top-level. Mock authority/sso-adopt/baseapi:
 * không upstream/DB/login thật.
 */

const enrichMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/authority', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authority')>();
  return { ...actual, resolveMustChangePasswordFlag: enrichMock };
});

const validateMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: validateMock };
});

const checkPwdMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return { ...actual, checkPwd: checkPwdMock };
});

import { POST as login } from '@/app/api/auth/login/route';
import { GET as sessionRoute } from '@/app/api/auth/session/route';
import { GET as ssoAdopt } from '@/app/api/auth/sso-adopt/route';
import {
  resolveMustChangePasswordFlagWith,
} from '@/lib/authority';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { mergeMustChangePassword } from '@/lib/must-change-password';
import { createSession, getSession } from '@/lib/session';
import { getOrAdoptSession } from '@/lib/session-adopt';
import { normalizeOperator } from '@/lib/sso-adopt';

const base = {
  userId: 'u-zzfake2887',
  userCode: 'ZZFAKE2887',
  userName: 'ZZFAKE 2887',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};

beforeEach(() => {
  enrichMock.mockReset();
  enrichMock.mockResolvedValue(undefined);
  validateMock.mockReset();
  checkPwdMock.mockReset();
});

describe('dot-2887 merge cờ tường minh', () => {
  it('snapshot absent giữ cờ true hiện có; explicit false xóa; cả hai absent -> false', () => {
    const absent = normalizeOperator({
      UserId: base.userId,
      UserCode: base.userCode,
    });
    expect(absent?.mustChangePassword).toBeUndefined();
    expect(
      mergeMustChangePassword({ ...base, mustChangePassword: true }, absent!)
        .mustChangePassword,
    ).toBe(true);
    expect(
      mergeMustChangePassword(
        { ...base, mustChangePassword: true },
        { ...base, mustChangePassword: false },
      ).mustChangePassword,
    ).toBe(false);
    expect(mergeMustChangePassword(null, absent!).mustChangePassword).toBe(
      false,
    );
    expect(
      mergeMustChangePassword(null, { ...base, mustChangePassword: true })
        .mustChangePassword,
    ).toBe(true);
  });
});

describe('dot-2887 enrich authoritative', () => {
  it('khớp userId mới tin; thiếu cờ/lệch danh tính/lỗi -> undefined', async () => {
    await expect(
      resolveMustChangePasswordFlagWith(base as never, async () => ({
        userId: base.userId,
        mustChangePassword: true,
      })),
    ).resolves.toBe(true);
    await expect(
      resolveMustChangePasswordFlagWith(base as never, async () => ({
        userId: base.userId,
      })),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(base as never, async () => ({
        userId: 'u-other',
        mustChangePassword: true,
      })),
    ).resolves.toBeUndefined();
    await expect(
      resolveMustChangePasswordFlagWith(base as never, async () => {
        throw new Error('upstream down');
      }),
    ).resolves.toBeUndefined();
  });
});

describe('dot-2887 adopt/login propagation', () => {
  it('adopt snapshot thiếu cờ + enrich true -> session flagged tường minh', async () => {
    validateMock.mockResolvedValue({ ...base });
    enrichMock.mockResolvedValue(true);
    const resolution = await getOrAdoptSession({
      cookies: {
        get: (name: string) =>
          name === SSO_COOKIE ? { value: 'tok-zz2887' } : undefined,
      },
    });
    expect(resolution?.operator.mustChangePassword).toBe(true);
    expect(getSession(resolution?.sessionId)?.mustChangePassword).toBe(true);
  });

  it('adopt snapshot thiếu cờ + enrich undefined -> false tường minh, không None', async () => {
    validateMock.mockResolvedValue({ ...base, userId: 'u-zz2887-b' });
    const resolution = await getOrAdoptSession({
      cookies: {
        get: (name: string) =>
          name === SSO_COOKIE ? { value: 'tok-zz2887-b' } : undefined,
      },
    });
    expect(resolution?.operator.mustChangePassword).toBe(false);
    expect(getSession(resolution?.sessionId)?.mustChangePassword).toBe(false);
  });

  it('route sso-adopt flagged -> redirect /doi-mat-khau', async () => {
    validateMock.mockResolvedValue({ ...base, mustChangePassword: true });
    const res = await ssoAdopt(
      new NextRequest('http://127.0.0.1:3533/api/auth/sso-adopt?next=/', {
        headers: { cookie: `${SSO_COOKIE}=tok-zz2887-c` },
      }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/doi-mat-khau');
  });

  it('route sso-adopt refresh cùng danh tính snapshot absent không mất cờ true', async () => {
    const { id } = createSession(
      { ...base, mustChangePassword: true } as never,
      'sso',
    );
    validateMock.mockResolvedValue({ ...base });
    const res = await ssoAdopt(
      new NextRequest('http://127.0.0.1:3533/api/auth/sso-adopt?next=/', {
        headers: {
          cookie: `${SESSION_COOKIE}=${id}; ${SSO_COOKIE}=tok-zz2887-d`,
        },
      }),
    );
    expect(res.headers.get('location')).toBe('/doi-mat-khau');
    expect(getSession(id)?.mustChangePassword).toBe(true);
  });

  it('login trực tiếp CheckPwd thiếu cờ + enrich true -> phiên hạn chế', async () => {
    checkPwdMock.mockResolvedValue({
      id: base.userId,
      account: base.userCode,
      topOrganizeId: base.topOrganizeId,
      mustChangePassword: false,
    });
    enrichMock.mockResolvedValue(true);
    const res = await login(
      new NextRequest('http://127.0.0.1:3533/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: base.userCode, password: 'x' }),
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { mustChangePassword?: unknown };
    expect(json.mustChangePassword).toBe(true);
  });

  it('session route trả cờ trong user và top-level', async () => {
    const { id } = createSession(
      { ...base, mustChangePassword: true } as never,
      'sso',
    );
    const res = await sessionRoute(
      new NextRequest('http://127.0.0.1:3533/api/auth/session', {
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    const json = (await res.json()) as {
      mustChangePassword?: unknown;
      user?: { mustChangePassword?: unknown };
    };
    expect(json.mustChangePassword).toBe(true);
    expect(json.user?.mustChangePassword).toBe(true);
  });
});
