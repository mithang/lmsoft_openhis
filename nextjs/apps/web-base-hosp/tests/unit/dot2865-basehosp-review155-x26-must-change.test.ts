import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2865 review155 slice2 X-26 MustChangePassword (decisions-vn
 * mục 2): cột Sys_UserLogOn.MustChangePassword + A346 reset đặt cờ
 * + login/operator mang cờ + đổi mật khẩu cá nhân xóa cờ + BFF/UI
 * ép đổi (phiên hạn chế). FAIL-on-base: entity 0 cột, BFF trả
 * mustChangeEnforced:false cứng, phiên có cờ vẫn gọi action khác,
 * đổi xong cờ phiên không xóa, chưa DDL/script ZZ.
 * callBase mock: không upstream/DB/login/DDL thật trong slice.
 */

const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

// Mẫu dot-2764: authority enrich mock, không upstream thật.
vi.mock('@/lib/authority', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authority')>();
  return {
    ...actual,
    resolveAdminAuthority: async (op: Record<string, unknown>) =>
      actual.hasAdminFlag(op as never),
    resolveRootAuthority: async (op: Record<string, unknown>) =>
      op.isRoot === true,
    resolveUserRootFlag: async () => false,
  };
});

import { POST as doiMatKhau } from '@/app/api/doi-mat-khau/route';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession, getSession } from '@/lib/session';
import { clearSsoMustChangePassword, normalizeOperator } from '@/lib/sso-adopt';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repoRoot = join(appRoot, '..', '..', '..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

const base = {
  userId: 'u-zzfake',
  userCode: 'ZZFAKE_MUSTCHANGE',
  userName: 'ZZFAKE must change',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};
const flagged = { ...base, mustChangePassword: true };
const admin = {
  ...base,
  userId: 'u-admin',
  userCode: 'admin-zz',
  isAdministrator: true,
};

function postBase(
  operator: Record<string, unknown>,
  action: string,
  body: Record<string, unknown> = {},
) {
  const { id } = createSession(operator as never);
  const res = baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: { cookie: `${SESSION_COOKIE}=${id}` },
    }),
  );
  return { id, res };
}

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ result: { message: 'ok' } });
});

describe('dot-2865 X-26 backend cột + domain + login', () => {
  it('entity Sys_UserLogOn + OperatorModel + SysUserVEntity có MustChangePassword', () => {
    const entity = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysUserLogOnEntity.cs',
    );
    expect(entity).toContain('MustChangePassword');
    const operator = readRepo(
      'Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Authentication/OperatorModel.cs',
    );
    expect(operator).toContain('MustChangePassword');
    const view = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/SysUser/SysUserVEntity.cs',
    );
    expect(view).toContain('MustChangePassword');
  });

  it('DDL idempotent: COL_LENGTH guard, bit NOT NULL DEFAULT 0, không DROP', () => {
    const rel = 'scripts/db/must-change-password-ddl.sql';
    expect(existsSync(join(appRoot, rel))).toBe(true);
    const ddl = readApp(rel);
    expect(ddl).toContain("COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword')");
    expect(ddl).toMatch(/ADD MustChangePassword bit NOT NULL/);
    expect(ddl).toContain('DEFAULT (0)');
    // Rollback DROP chỉ nằm trong comment, không chạy khi chạy script.
    const executable = ddl
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    expect(executable).not.toMatch(/DROP\s+(COLUMN|TABLE)/i);
    // Chạy lại là no-op + verify đọc lại cột/default.
    expect(ddl).toContain('sys.columns');
  });

  it('domain: RevisePassword (admin) đặt cờ 1, ChangePersonalPassword xóa 0, guard cột thiếu', () => {
    const dmn = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/SysUserDmnService.cs',
    );
    expect(dmn).toContain('ChangePersonalPassword');
    expect(dmn).toMatch(/MustChangePassword\s*=\s*@mustChange/);
    expect(dmn).toContain("COL_LENGTH('dbo.Sys_UserLogOn', 'MustChangePassword')");
    const iface = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/IDomainServices/SystemManage/ISysUserDmnService.cs',
    );
    expect(iface).toContain('bool RevisePassword');
    expect(iface).toContain('bool ChangePersonalPassword');
  });

  it('HOSP.API: A346 ack mustChangeEnforced từ domain, cá nhân xóa cờ', () => {
    const api = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.UserStaff.cs',
    );
    expect(api).toContain('mustChangeEnforced');
    expect(api).toContain('ChangePersonalPassword');
    expect(api).toContain('mustChangePassword = true');
    expect(api).toContain('mustChangePassword = false');
  });

  it('login Center: UserLogin + BuildLoginStatusOpr mang cờ vào operator', () => {
    const svc = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysUser/SysUserVDmnService.cs',
    );
    expect(svc).toContain('GetMustChangePasswordAsync');
    expect(svc).toContain('MustChangePassword = mustChange');
    expect(svc).toContain('MustChangePassword = await GetMustChangePasswordAsync');
    const checkPwd = readRepo('Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs');
    expect(checkPwd).toContain('MustChangePassword=logResult.Data.MustChangePassword');
  });

  it('script ZZ live-ready: verify chỉ đọc, cleanup chỉ dòng ZZFAKE', () => {
    const verifyRel = 'scripts/fake-seed/verify-zzfake-must-change.sql';
    const cleanupRel = 'scripts/fake-seed/cleanup-zzfake-must-change.sql';
    expect(existsSync(join(appRoot, verifyRel))).toBe(true);
    expect(existsSync(join(appRoot, cleanupRel))).toBe(true);
    const verify = readApp(verifyRel);
    expect(verify).toContain("LIKE 'ZZFAKE%'");
    expect(verify).not.toMatch(/^\s*(UPDATE|INSERT|DELETE)\b/im);
    const cleanup = readApp(cleanupRel);
    expect(cleanup).toContain("LIKE 'ZZFAKE%'");
    expect(cleanup).toMatch(/MustChangePassword\s*=\s*0/);
    expect(cleanup).not.toMatch(/DELETE\s+FROM/i);
  });
});

describe('dot-2865 X-26 BFF phiên hạn chế', () => {
  it('cờ bật: action khác bị 403 MUST_CHANGE_PASSWORD, không upstream', async () => {
    const { res } = postBase(flagged, 'SysNation_SubmitForm', {});
    const r = await res;
    expect(r.status).toBe(403);
    const json = (await r.json()) as { kind?: string; mustChangePassword?: unknown };
    expect(json.kind).toBe('MUST_CHANGE_PASSWORD');
    expect(json.mustChangePassword).toBe(true);
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('cờ bật: admin cũng không reset người khác trước khi tự đổi', async () => {
    const { res } = postBase(
      { ...admin, mustChangePassword: true },
      'User_SubmitRevisePassword',
      { keyValue: 'u-target', userPassword: 'MatKhauTam9' },
    );
    const r = await res;
    expect(r.status).toBe(403);
    expect(((await r.json()) as { kind?: string }).kind).toBe(
      'MUST_CHANGE_PASSWORD',
    );
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('cờ bật: tự đổi qua /api/base được phép và xóa cờ phiên BFF', async () => {
    callBaseMock.mockResolvedValue({
      result: { message: 'ok', mustChangePassword: false, mustChangeEnforced: true },
    });
    const { id, res } = postBase(flagged, 'User_SubmitPersonalPassword', {
      newpwd: 'MatKhauMoi9',
    });
    const r = await res;
    expect(r.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(getSession(id)?.mustChangePassword).toBe(false);
  });

  it('A346: mustChangeEnforced theo ack backend, thiếu ack = false trung thực', async () => {
    callBaseMock.mockResolvedValue({
      result: { message: 'ok', mustChangePassword: true, mustChangeEnforced: true },
    });
    const first = await postBase(admin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: 'MatKhauTam9',
    }).res;
    expect(first.status).toBe(200);
    const j1 = (await first.json()) as Record<string, unknown>;
    expect(j1.mustChangePassword).toBe(true);
    expect(j1.mustChangeEnforced).toBe(true);

    callBaseMock.mockResolvedValue({ result: { message: 'ok' } });
    const second = await postBase(admin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: 'MatKhauTam9',
    }).res;
    const j2 = (await second.json()) as Record<string, unknown>;
    expect(j2.mustChangeEnforced).toBe(false);
  });

  it('normalizeOperator: MustChangePassword bool qua, rác fail-closed', () => {
    const op = normalizeOperator({
      UserId: 'u-1',
      UserCode: 'ZZFAKE_MUSTCHANGE',
      MustChangePassword: true,
    });
    expect(op?.mustChangePassword).toBe(true);
    expect(
      normalizeOperator({
        UserId: 'u-1',
        UserCode: 'ZZFAKE_MUSTCHANGE',
        MustChangePassword: 'true',
      }),
    ).toBeNull();
  });

  it('clearSsoMustChangePassword: Lua compare-and-set, SIDELINED không hồi sinh', async () => {
    const raw = JSON.stringify({ UserId: 'u-1', MustChangePassword: true });
    const evalMock = vi.fn(async () => 1);
    const client = { get: async () => raw, eval: evalMock } as never;
    await expect(clearSsoMustChangePassword('tok-zz', client)).resolves.toBe(true);
    expect(evalMock).toHaveBeenCalledTimes(1);
    const args = evalMock.mock.calls[0] as unknown[];
    expect(String(args[0])).toContain('KEEPTTL');
    expect(args[3]).toBe(raw);
    expect(JSON.parse(String(args[4])).MustChangePassword).toBe(false);

    const sidelined = {
      get: async () => 'SIDELINED',
      eval: vi.fn(async () => 1),
    } as never;
    await expect(clearSsoMustChangePassword('tok-zz', sidelined)).resolves.toBe(false);
    expect((sidelined as { eval: ReturnType<typeof vi.fn> }).eval).not.toHaveBeenCalled();
  });

  it('/api/doi-mat-khau: đổi xong xóa cờ phiên BFF', async () => {
    callBaseMock.mockResolvedValue({
      result: { message: 'ok', mustChangePassword: false, mustChangeEnforced: true },
    });
    const { id } = createSession(flagged as never);
    const res = await doiMatKhau(
      new NextRequest('http://127.0.0.1:3533/api/doi-mat-khau', {
        method: 'POST',
        body: JSON.stringify({ newpwd: 'MatKhauMoi9', renewpwd: 'MatKhauMoi9' }),
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(getSession(id)?.mustChangePassword).toBe(false);
  });
});

describe('dot-2865 X-26 UI ép đổi', () => {
  it('trang /doi-mat-khau riêng + requireOperator chuyển hướng khi cờ bật', () => {
    expect(existsSync(join(appRoot, 'src/app/doi-mat-khau/page.tsx'))).toBe(true);
    const guard = readApp('src/lib/require-operator.ts');
    expect(guard).toContain('operatorMustChangePassword');
    expect(guard).toContain('redirect(MUST_CHANGE_PASSWORD_PATH)');
    const form = readApp('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');
    expect(form).toContain('mustChangePassword');
    expect(form).toContain('buộc đổi mật khẩu');
  });

  it('AdminReset UI: nhánh enforced=true nói hệ thống buộc đổi, login chuyển trang đổi', () => {
    const ui = readApp('src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx');
    expect(ui).toContain('mustChangeEnforced === true');
    expect(ui).toContain('hệ thống sẽ buộc đổi');
    const login = readApp('src/components/LoginForm.tsx');
    expect(login).toContain('mustChangePassword');
    expect(login).toContain('/doi-mat-khau');
  });
});
