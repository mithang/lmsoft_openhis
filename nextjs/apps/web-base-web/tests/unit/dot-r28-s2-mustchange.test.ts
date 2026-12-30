import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import { GET as ssoAdoptGet } from '@/app/api/auth/sso-adopt/route';
import { POST as doiMatKhauPost } from '@/app/api/doi-mat-khau/route';
import { baseBffPost } from '@/lib/base-bff';
import { resolveMustChangePasswordFlagWith } from '@/lib/baseapi';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  MUST_CHANGE_PASSWORD_KIND,
  ackMustChangeEnforced,
  mustChangeForbidden,
  operatorMustChangeFlag,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import {
  validatePersonalPassword,
  validatePersonalPasswordValue,
} from '@/lib/personal-password';
import { createSession, getSession, updateSessionOperator } from '@/lib/session';
import { clearSsoMustChangePassword, normalizeOperator } from '@/lib/sso-adopt';

/**
 * Vòng 28 S2 web-base-web — MustChangePassword đối chiếu
 * web-base-hosp dot-2865/2878/2887 + SSO gốc: cờ DB
 * Sys_UserLogOn.MustChangePassword đi theo operator (CheckPwd /
 * Redis SSO / enrich BuildLoginStatusOpr), phiên hạn chế chỉ đổi
 * mật khẩu/đăng xuất, mọi route dữ liệu + dispatch /api/base chặn
 * 403 fail-closed, đổi xong xóa cờ session + Redis. Upstream giả
 * lập hoàn toàn: không mạng, không đăng nhập thật, không POST ghi
 * thật.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const mockCheckPwd = vi.hoisted(() => vi.fn());
const mockResolveFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return {
    ...mod,
    checkPwd: mockCheckPwd,
    resolveMustChangePasswordFlag: mockResolveFlag,
  };
});

const mockValidateSsoToken = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, validateSsoToken: mockValidateSsoToken };
});

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const operator = {
  userId: 'user-r28-s2',
  userCode: 'NV28S2',
  userName: 'Người kiểm vòng 28 S2',
  organizeId: 'org-r28-s2',
  topOrganizeId: 'top-org-r28-s2',
};

function sessionCookie(flag: boolean): string {
  const { id } = createSession(withMustChangePassword(operator, flag));
  return `${SESSION_COOKIE}=${id}`;
}

function reqWithCookie(
  path: string,
  cookie: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
) {
  return new NextRequest(`http://127.0.0.1:3538${path}`, {
    method: init.method,
    body: init.body,
    headers: { cookie, ...init.headers },
  });
}

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue({ result: { message: 'Thao tác thành công.' } });
  mockCheckPwd.mockReset();
  mockResolveFlag.mockReset();
  mockResolveFlag.mockResolvedValue(undefined);
  mockValidateSsoToken.mockReset();
});

describe('vòng 28 S2 — helper cờ must-change', () => {
  it('chỉ boolean true mới là cờ bật; rác/thiếu không khóa oan', () => {
    expect(operatorMustChangePassword(withMustChangePassword(operator, true))).toBe(true);
    expect(operatorMustChangePassword(withMustChangePassword(operator, false))).toBe(false);
    expect(operatorMustChangePassword(operator)).toBe(false);
    expect(operatorMustChangePassword(null)).toBe(false);
    expect(
      operatorMustChangePassword({ ...operator, mustChangePassword: 'true' } as never),
    ).toBe(false);
    expect(operatorMustChangeFlag(operator)).toBeUndefined();
    expect(operatorMustChangeFlag(withMustChangePassword(operator, false))).toBe(false);
  });

  it('mustChangeForbidden: cờ bật 403 kind + no-store, không cờ null', async () => {
    const cookie = sessionCookie(true);
    const req = reqWithCookie('/api/menu', cookie);
    const res = mustChangeForbidden(req, withMustChangePassword(operator, true));
    expect(res?.status).toBe(403);
    expect(res?.headers.get('cache-control')).toBe('no-store');
    const json = await res?.json();
    expect(json.kind).toBe(MUST_CHANGE_PASSWORD_KIND);
    expect(json.mustChangePassword).toBe(true);
    expect(json.error).toContain('mật khẩu tạm');
    expect(mustChangeForbidden(req, operator)).toBeNull();
  });

  it('ackMustChangeEnforced chỉ true tường minh', () => {
    expect(ackMustChangeEnforced({ result: { mustChangeEnforced: true } })).toBe(true);
    expect(ackMustChangeEnforced({ mustChangeEnforced: true })).toBe(true);
    expect(ackMustChangeEnforced({ result: { message: 'ok' } })).toBe(false);
    expect(ackMustChangeEnforced(null)).toBe(false);
    expect(ackMustChangeEnforced('ok')).toBe(false);
  });
});

describe('vòng 28 S2 — validate mật khẩu cá nhân đúng gốc', () => {
  it('thiếu/lệch/yếu đều lỗi tiếng Việt; hợp lệ qua', () => {
    expect(validatePersonalPassword('', '')).toContain('Vui lòng nhập');
    expect(validatePersonalPassword('abc123', 'abc124')).toContain('không khớp');
    expect(validatePersonalPassword('abcdef', 'abcdef')).toContain('chưa đủ phức tạp');
    expect(validatePersonalPassword('123456', '123456')).toContain('chưa đủ phức tạp');
    expect(validatePersonalPassword('abc123', 'abc123')).toBeNull();
    expect(validatePersonalPassword('mậtkhẩu1', 'mậtkhẩu1')).toBeNull();
    expect(validatePersonalPasswordValue('abc123')).toBeNull();
    expect(validatePersonalPasswordValue(123456)).toContain('Vui lòng nhập');
  });
});

describe('vòng 28 S2 — normalizeOperator + xóa cờ Redis SSO', () => {
  const base = { UserId: 'u1', UserCode: 'NV1' };
  it('map cờ PascalCase/biến thể hoa-thường; lệch nhau/sai kiểu từ chối phiên', () => {
    expect(operatorMustChangePassword(normalizeOperator({ ...base, MustChangePassword: true }))).toBe(true);
    expect(operatorMustChangePassword(normalizeOperator({ ...base, mustchangepassword: true }))).toBe(true);
    expect(operatorMustChangeFlag(normalizeOperator({ ...base, MustChangePassword: false }))).toBe(false);
    expect(operatorMustChangeFlag(normalizeOperator(base))).toBeUndefined();
    expect(normalizeOperator({ ...base, MustChangePassword: true, mustchangepassword: false })).toBeNull();
    expect(normalizeOperator({ ...base, MustChangePassword: 'true' })).toBeNull();
    expect(normalizeOperator({ ...base, MustChangePassword: 1 })).toBeNull();
  });

  it('clearSsoMustChangePassword CAS: chỉ ghi khi mọi khóa cờ true', async () => {
    const raw = JSON.stringify({ UserId: 'u1', MustChangePassword: true, mustchangepassword: true });
    const evalFn = vi.fn().mockResolvedValue(1);
    const ok = await clearSsoMustChangePassword('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
      get: vi.fn().mockResolvedValue(raw),
      eval: evalFn,
    });
    expect(ok).toBe(true);
    const next = JSON.parse(evalFn.mock.calls[0][4] as string);
    expect(next.MustChangePassword).toBe(false);
    expect(next.mustchangepassword).toBeUndefined();

    const eval2 = vi.fn();
    expect(
      await clearSsoMustChangePassword('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
        get: vi.fn().mockResolvedValue('SIDELINED'),
        eval: eval2,
      }),
    ).toBe(false);
    expect(
      await clearSsoMustChangePassword('3f2504e0-4f89-41d3-9a0c-0305e82c3301', {
        get: vi.fn().mockResolvedValue(JSON.stringify({ UserId: 'u1' })),
        eval: eval2,
      }),
    ).toBe(false);
    expect(eval2).not.toHaveBeenCalled();
  });
});

describe('vòng 28 S2 — enrich authoritative BuildLoginStatusOpr', () => {
  it('khớp userId mới tin cờ; lệch/lỗi/thiếu -> undefined', async () => {
    const fetchTrue = vi.fn().mockResolvedValue({ userId: operator.userId, mustChangePassword: true });
    expect(await resolveMustChangePasswordFlagWith(operator, fetchTrue)).toBe(true);
    const fetchOne = vi.fn().mockResolvedValue({ userId: operator.userId, MustChangePassword: 0 });
    expect(await resolveMustChangePasswordFlagWith(operator, fetchOne)).toBe(false);
    const fetchMismatch = vi.fn().mockResolvedValue({ userId: 'nguoi-khac', mustChangePassword: true });
    expect(await resolveMustChangePasswordFlagWith(operator, fetchMismatch)).toBeUndefined();
    const fetchThrow = vi.fn().mockRejectedValue(new Error('mạng'));
    expect(await resolveMustChangePasswordFlagWith(operator, fetchThrow)).toBeUndefined();
    expect(await resolveMustChangePasswordFlagWith({ userId: '' }, fetchTrue)).toBeUndefined();
  });
});

describe('vòng 28 S2 — session update operator tại chỗ', () => {
  it('xóa cờ trên chính phiên; id lạ không hồi sinh', () => {
    const { id } = createSession(withMustChangePassword(operator, true));
    expect(operatorMustChangePassword(getSession(id))).toBe(true);
    expect(updateSessionOperator(id, withMustChangePassword(operator, false))).toBe(true);
    expect(operatorMustChangePassword(getSession(id))).toBe(false);
    expect(updateSessionOperator('khong-ton-tai', operator)).toBe(false);
    expect(getSession('khong-ton-tai')).toBeNull();
  });
});

describe('vòng 28 S2 — đăng nhập trực tiếp mang cờ', () => {
  function loginReq() {
    return new NextRequest('http://127.0.0.1:3538/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'NV28S2', password: 'mat-khau-tam' }),
    });
  }
  it('CheckPwd cờ bật -> response mustChangePassword + phiên hạn chế', async () => {
    mockCheckPwd.mockResolvedValue({
      id: operator.userId,
      account: operator.userCode,
      topOrganizeId: operator.topOrganizeId,
      mustChangePassword: true,
    });
    const res = await loginPost(loginReq());
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.mustChangePassword).toBe(true);
    expect(json.user.mustChangePassword).toBe(true);
    const setCookie = res.headers.get('set-cookie') ?? '';
    const id = setCookie.split(';')[0].split('=')[1];
    expect(operatorMustChangePassword(getSession(id))).toBe(true);
  });
  it('enrich true dù CheckPwd false vẫn hạn chế; cả hai false thì phiên thường', async () => {
    mockCheckPwd.mockResolvedValue({
      id: operator.userId,
      account: operator.userCode,
      topOrganizeId: operator.topOrganizeId,
      mustChangePassword: false,
    });
    mockResolveFlag.mockResolvedValue(true);
    const res = await loginPost(loginReq());
    expect((await res.json()).mustChangePassword).toBe(true);

    mockResolveFlag.mockResolvedValue(false);
    const res2 = await loginPost(loginReq());
    expect((await res2.json()).mustChangePassword).toBe(false);
  });
});

describe('vòng 28 S2 — nhận phiên SSO', () => {
  it('snapshot cờ bật -> 302 trang đổi mật khẩu; authoritative false thắng snapshot', async () => {
    mockValidateSsoToken.mockResolvedValue(withMustChangePassword(operator, true));
    const res = await ssoAdoptGet(
      reqWithCookie('/api/auth/sso-adopt?next=/co-so', `${SSO_COOKIE}=tok-1`),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/doi-mat-khau');

    mockResolveFlag.mockResolvedValue(false);
    const res2 = await ssoAdoptGet(
      reqWithCookie('/api/auth/sso-adopt?next=/co-so', `${SSO_COOKIE}=tok-2`),
    );
    expect(res2.headers.get('location')).toBe('/co-so');
  });
  it('snapshot thiếu cờ + authoritative true vẫn bị ép; phiên BFF có cờ đi thẳng trang đổi', async () => {
    mockValidateSsoToken.mockResolvedValue(operator);
    mockResolveFlag.mockResolvedValue(true);
    const res = await ssoAdoptGet(
      reqWithCookie('/api/auth/sso-adopt?next=/co-so', `${SSO_COOKIE}=tok-3`),
    );
    expect(res.headers.get('location')).toBe('/doi-mat-khau');

    const res2 = await ssoAdoptGet(
      reqWithCookie('/api/auth/sso-adopt?next=/co-so', sessionCookie(true)),
    );
    expect(res2.headers.get('location')).toBe('/doi-mat-khau');
    const res3 = await ssoAdoptGet(
      reqWithCookie('/api/auth/sso-adopt?next=/co-so', sessionCookie(false)),
    );
    expect(res3.headers.get('location')).toBe('/co-so');
  });
});

describe('vòng 28 S2 — session route + dispatch /api/base', () => {
  it('GET /api/auth/session trả cờ ở user và top-level', async () => {
    const res = await sessionGet(reqWithCookie('/api/auth/session', sessionCookie(true)));
    const json = await res.json();
    expect(json.mustChangePassword).toBe(true);
    expect(json.user.mustChangePassword).toBe(true);
  });

  function basePost(cookie: string, body: unknown) {
    return reqWithCookie('/api/base', cookie, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }
  it('phiên hạn chế: action khác 403 không upstream; tự đổi yếu 400; tự đổi hợp lệ xóa cờ', async () => {
    const cookie = sessionCookie(true);
    const blocked = await baseBffPost(
      basePost(cookie, { action: 'User_SubmitForm', entity: {} }),
    );
    expect(blocked.status).toBe(403);
    expect((await blocked.json()).kind).toBe(MUST_CHANGE_PASSWORD_KIND);
    expect(mockCallBase).not.toHaveBeenCalled();

    const weak = await baseBffPost(
      basePost(cookie, { action: 'User_SubmitPersonalPassword', newpwd: 'abcdef' }),
    );
    expect(weak.status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();

    const ok = await baseBffPost(
      basePost(cookie, {
        action: 'User_SubmitPersonalPassword',
        newpwd: 'abc123',
        userCode: 'NGUOI-KHAC',
      }),
    );
    expect(ok.status).toBe(200);
    // Chỉ đúng {newpwd} lên upstream, tài khoản từ session.
    expect(mockCallBase.mock.calls[0][1]).toEqual({ newpwd: 'abc123' });
    // Vòng 32 S5: đổi mật khẩu xong xoay id phiên — id cũ chết,
    // cờ xóa trên id mới trong Set-Cookie.
    const oldId = cookie.split('=')[1];
    const newId = (ok.headers.get('set-cookie') ?? '').split(';')[0].split('=')[1];
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(operatorMustChangePassword(getSession(newId))).toBe(false);
  });
});

describe('vòng 28 S2 — POST /api/doi-mat-khau', () => {
  function post(cookie: string | null, body: unknown) {
    return new NextRequest('http://127.0.0.1:3538/api/doi-mat-khau', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
    });
  }
  it('chưa đăng nhập 401; lệch/yếu 400 không upstream; hợp lệ 200 + xóa cờ phiên', async () => {
    expect((await doiMatKhauPost(post(null, { newpwd: 'abc123', renewpwd: 'abc123' }))).status).toBe(401);

    const cookie = sessionCookie(true);
    const mismatch = await doiMatKhauPost(post(cookie, { newpwd: 'abc123', renewpwd: 'abc124' }));
    expect(mismatch.status).toBe(400);
    expect(mockCallBase).not.toHaveBeenCalled();

    const ok = await doiMatKhauPost(
      post(cookie, { newpwd: 'abc123', renewpwd: 'abc123', userCode: 'NGUOI-KHAC' }),
    );
    expect(ok.status).toBe(200);
    const json = await ok.json();
    expect(json.mustChangePassword).toBe(false);
    expect(mockCallBase.mock.calls[0][0]).toBe('User_SubmitPersonalPassword');
    expect(mockCallBase.mock.calls[0][1]).toEqual({ newpwd: 'abc123' });
    // Vòng 32 S5: xoay id phiên sau đổi mật khẩu (xem trên).
    const oldId = cookie.split('=')[1];
    const newId = (ok.headers.get('set-cookie') ?? '').split(';')[0].split('=')[1];
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(operatorMustChangePassword(getSession(newId))).toBe(false);
  });
});

describe('vòng 28 S2 — audit phân loại route + khóa UI/guard nguồn', () => {
  it('mọi route dữ liệu gắn mustChangeForbidden; exempt đúng danh sách', () => {
    const apiRoot = join(appRoot, 'src/app/api');
    const routes: string[] = [];
    const walk = (dir: string, prefix: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(join(dir, entry.name), `${prefix}${entry.name}/`);
        else if (entry.name === 'route.ts') routes.push(`${prefix}route.ts`);
      }
    };
    walk(apiRoot, '');
    const exempt = new Set([
      'auth/login/route.ts',
      'auth/logout/route.ts',
      'auth/session/route.ts',
      'auth/sso-adopt/route.ts',
      'auth/return-sso-home/route.ts',
      'health/route.ts',
      // Dispatch chặn theo action trong lib/base-bff (test hành vi ở trên).
      'base/route.ts',
      // Chính đường đổi mật khẩu của phiên hạn chế.
      'doi-mat-khau/route.ts',
    ]);
    expect(routes.length).toBeGreaterThan(30);
    for (const rel of routes) {
      const src = readFileSync(join(apiRoot, rel), 'utf8');
      if (exempt.has(rel)) {
        expect(src, rel).not.toContain('mustChangeForbidden(req');
      } else {
        expect(src, rel).toContain('mustChangeForbidden(req, operator)');
      }
    }
    const baseBff = readApp('src/lib/base-bff.ts');
    expect(baseBff).toContain("action !== 'User_SubmitPersonalPassword'");
    expect(baseBff).toContain('MUST_CHANGE_PASSWORD_KIND');
  });

  it('trang đổi mật khẩu mẫu 3 trắng/#003087, tiếng Việt có dấu, không Shell; guard trang + LoginForm', () => {
    const page = readApp('src/app/doi-mat-khau/page.tsx');
    expect(page).toContain('Đổi mật khẩu');
    expect(page).toContain('Bảo mật tài khoản');
    expect(page).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(page).not.toContain('#073B5C');
    expect(page).not.toContain('#0A4D73');
    expect(page).not.toContain('gradient');
    expect(page).toContain('LogoutButton');
    expect(page).not.toContain("from '@/components/Shell'");
    expect(page).toContain('!mustChangePassword');
    const client = readApp('src/app/doi-mat-khau/ChangePasswordClient.tsx');
    expect(client).toContain('Hệ thống buộc đổi mật khẩu');
    expect(client).toContain('Xác nhận mật khẩu mới');
    expect(client).toContain("fetch('/api/doi-mat-khau'");
    const requireOperator = readApp('src/lib/require-operator.ts');
    expect(requireOperator).toContain('MUST_CHANGE_PASSWORD_PATH');
    const loginForm = readApp('src/components/LoginForm.tsx');
    expect(loginForm).toContain("router.push('/doi-mat-khau')");
  });
});
