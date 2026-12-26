import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2764 review139 slice1 (X-07 + A346, decisions-vn-group34
 * mục 3+2, user ủy quyền 2026-12-26 tự quyết theo luật VN):
 * gate admin bộ ba (IsRoot/IsAdministrator/hosp administrator)
 * tại BFF cho đúng 20 action login-only-sensitive-identity +
 * mở User_SubmitRevisePassword cho admin (admin thường không
 * reset tài khoản IsRoot), audit log mọi lần gọi kể cả 403,
 * không log/echo mật khẩu. FAIL-on-base: 20 action chưa gate
 * (user thường qua được tới validator/upstream), A346 còn
 * BLOCKED cứng kể cả admin, chưa có audit authz.
 * callBase + authority mock: không upstream/DB/login thật.
 */

const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

const authorityState = vi.hoisted(() => ({
  failEnrich: false,
  targetIsRoot: false as boolean | null,
}));
vi.mock('@/lib/authority', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authority')>();
  return {
    ...actual,
    resolveAdminAuthority: async (op: Record<string, unknown>) => {
      if (authorityState.failEnrich) throw new Error('enrich down');
      return actual.hasAdminFlag(op as never);
    },
    resolveRootAuthority: async (op: Record<string, unknown>) =>
      op.isRoot === true,
    resolveUserRootFlag: async () => authorityState.targetIsRoot,
  };
});

import { ADMIN_ONLY_WRITE_ACTIONS, WRITE_ACTION_AUTHZ_CLASS } from '@/lib/authority';
import { baseBffGet, baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';

const SENSITIVE_20 = [
  'Organize_DeleteForm',
  'Organize_SubmitForm',
  'Role_DeleteForm',
  'Role_SubmitForm',
  'Role_SubmitRoleUser',
  'User_DisabledAccount',
  'User_EnabledAccount',
  'User_UpdateUserRole',
  'User_SubmitUserStaff',
  'User_SubmitUserYfbm',
  'Module_DeleteForm',
  'Module_SubmitForm',
  'Application_AuthAllOrganize',
  'Application_AuthCancelAllOrganize',
  'Application_SubmitForm',
  'Application_UpdateAuthOrganizeList',
  'SysGlobalConfig_SubmitForm',
  'Registor_SubmitForm',
  'SysMedicineAuthority_SubmitForm',
  'SysMedicineAuthorityRelation_UpdateAuthority',
];

const base = {
  userId: 'u-actor',
  userCode: 'nv01',
  userName: 'Nhan vien',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};
const nonAdmin = { ...base };
const admin = { ...base, userId: 'u-admin', isAdministrator: true };
const hospAdmin = { ...base, userId: 'u-hosp', isHospAdministrator: true };
const root = { ...base, userId: 'u-root', isRoot: true };

function post(
  operator: Record<string, unknown>,
  action: string,
  body: Record<string, unknown> = {},
): Promise<Response> {
  const { id } = createSession(operator as never);
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers: {
        cookie: `${SESSION_COOKIE}=${id}`,
        'x-forwarded-for': '10.0.0.9, 10.0.0.1',
      },
    }),
  );
}

let auditLines: Record<string, unknown>[] = [];
let infoSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'ok' });
  authorityState.failEnrich = false;
  authorityState.targetIsRoot = false;
  auditLines = [];
  infoSpy = vi.spyOn(console, 'info').mockImplementation((line: unknown) => {
    if (typeof line === 'string') {
      try {
        const parsed = JSON.parse(line) as Record<string, unknown>;
        if (parsed.type === 'authz_audit') auditLines.push(parsed);
      } catch {
        /* dòng log khác bỏ qua */
      }
    }
  });
});

afterEach(() => {
  infoSpy.mockRestore();
});

describe('dot-2764 X-07 gate admin 20 action nhạy cảm', () => {
  it('registry: đúng 20 action decisions mục 3 ở lớp admin, khớp set gate', () => {
    expect([...ADMIN_ONLY_WRITE_ACTIONS].sort()).toEqual(
      [...SENSITIVE_20].sort(),
    );
    for (const action of SENSITIVE_20) {
      expect(WRITE_ACTION_AUTHZ_CLASS[action], action).toBe(
        'admin-only-sensitive-identity',
      );
    }
    const inClass = Object.entries(WRITE_ACTION_AUTHZ_CLASS)
      .filter(([, cls]) => cls === 'admin-only-sensitive-identity')
      .map(([action]) => action)
      .sort();
    expect(inClass).toEqual([...SENSITIVE_20].sort());
  });

  it('fake không-admin bị 403 cả 20, không upstream, audit denied đủ 20 kèm IP', async () => {
    for (const action of SENSITIVE_20) {
      const res = await post(nonAdmin, action, {});
      expect(res.status, action).toBe(403);
      const json = (await res.json()) as { kind?: string };
      expect(json.kind, action).toBe('FORBIDDEN_ADMIN_ONLY');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(20);
    for (const [i, line] of auditLines.entries()) {
      expect(line.action).toBe(SENSITIVE_20[i]);
      expect(line.outcome).toBe('denied_403');
      expect(line.actorUserId).toBe('u-actor');
      expect(line.organizeId).toBe('org-top'); // ctx.organizeId = sessionOrganizeId (top ưu tiên)
      expect(line.ip).toBe('10.0.0.9');
      expect(typeof line.ts).toBe('string');
    }
  });

  it('admin bộ ba qua gate bằng invalid payload (400 validator, không 403), audit theo kết quả cuối (dot-2771)', async () => {
    for (const operator of [admin, hospAdmin, root]) {
      auditLines = [];
      for (const action of SENSITIVE_20) {
        const res = await post(operator, action, {});
        expect(res.status, `${operator.userId} ${action}`).not.toBe(403);
        expect([400, 200], `${operator.userId} ${action}`).toContain(
          res.status,
        );
      }
      expect(auditLines).toHaveLength(20);
      // dot-2771: audit 1 dòng theo kết quả cuối, không còn
      // 'allowed' ghi trước validator.
      expect(
        auditLines.every((l) =>
          ['validation_400', 'allowed_success'].includes(
            l.outcome as string,
          ),
        ),
      ).toBe(true);
    }
  });

  it('enrich quyền lỗi -> 502 fail-closed + audit, không upstream', async () => {
    authorityState.failEnrich = true;
    const res = await post(nonAdmin, 'Role_SubmitForm', {});
    expect(res.status).toBe(502);
    const json = (await res.json()) as { kind?: string };
    expect(json.kind).toBe('AUTHORITY_UNAVAILABLE');
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0].outcome).toBe('authority_unavailable_502');
  });

  it('action ngoài 20 không bị gate mới (master-data invalid -> 400, không audit authz)', async () => {
    const res = await post(nonAdmin, 'SysNation_SubmitForm', {});
    expect(res.status).toBe(400);
    expect(auditLines).toHaveLength(0);
  });
});

describe('dot-2764 A346 User_SubmitRevisePassword gate admin', () => {
  const SECRET = 'MatKhauTam9';

  it('không-admin 403 + audit denied, không upstream/echo mật khẩu', async () => {
    const res = await post(nonAdmin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: SECRET,
    });
    expect(res.status).toBe(403);
    const text = await res.text();
    expect(text).not.toContain(SECRET);
    expect(JSON.parse(text).kind).toBe('FORBIDDEN_ADMIN_ONLY');
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0]).toMatchObject({
      action: 'User_SubmitRevisePassword',
      outcome: 'denied_403',
      actorUserId: 'u-actor',
      targetUserId: 'u-target',
      ip: '10.0.0.9',
    });
    expect(JSON.stringify(auditLines)).not.toContain(SECRET);
  });

  it('admin invalid payload qua gate rồi 400 (thiếu khóa/mật khẩu yếu/field lạ), audit validation', async () => {
    for (const body of [
      {},
      { keyValue: 'u-target' },
      { keyValue: 'u-target', userPassword: 'yeu' },
      { keyValue: 'u-target', userPassword: SECRET, entity: { Id: 'x' } },
      { keyValue: 123, userPassword: SECRET },
      { keyValue: 'u-target', KeyValue: 'u-khac', userPassword: SECRET },
    ]) {
      auditLines = [];
      const res = await post(admin, 'User_SubmitRevisePassword', body);
      expect(res.status, JSON.stringify(Object.keys(body))).toBe(400);
      expect(await res.text()).not.toContain(SECRET);
      expect(auditLines).toHaveLength(1);
      expect(auditLines[0].outcome).toBe('validation_400');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('admin thường không reset tài khoản IsRoot -> 403 FORBIDDEN_ROOT_TARGET + audit', async () => {
    authorityState.targetIsRoot = true;
    for (const operator of [admin, hospAdmin]) {
      auditLines = [];
      const res = await post(operator, 'User_SubmitRevisePassword', {
        keyValue: 'u-root-target',
        userPassword: SECRET,
      });
      expect(res.status).toBe(403);
      expect((await res.json()).kind).toBe('FORBIDDEN_ROOT_TARGET');
      expect(auditLines[0].outcome).toBe('denied_root_target_403');
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('không xác minh được IsRoot đích -> 502 fail-closed + audit', async () => {
    authorityState.targetIsRoot = null;
    const res = await post(admin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: SECRET,
    });
    expect(res.status).toBe(502);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines[0].outcome).toBe('authority_unavailable_502');
  });

  it('admin reset user thường + root reset IsRoot -> upstream đúng payload, 200, audit success không mật khẩu', async () => {
    const res = await post(admin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: SECRET,
    });
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain(SECRET);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(callBaseMock.mock.calls[0][0]).toBe('User_SubmitRevisePassword');
    expect(callBaseMock.mock.calls[0][1]).toEqual({
      keyValue: 'u-target',
      userPassword: SECRET,
    });
    expect(auditLines[0]).toMatchObject({
      outcome: 'allowed_success',
      actorUserId: 'u-admin',
      targetUserId: 'u-target',
    });
    expect(JSON.stringify(auditLines)).not.toContain(SECRET);

    authorityState.targetIsRoot = true;
    const resRoot = await post(root, 'User_SubmitRevisePassword', {
      keyValue: 'u-root-target',
      userPassword: SECRET,
    });
    expect(resRoot.status).toBe(200);
  });

  it('upstream lỗi -> 502 + audit upstream_502, không echo mật khẩu', async () => {
    callBaseMock.mockRejectedValue(new Error('upstream down'));
    const res = await post(admin, 'User_SubmitRevisePassword', {
      keyValue: 'u-target',
      userPassword: SECRET,
    });
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain(SECRET);
    expect(auditLines[0].outcome).toBe('upstream_502');
  });

  it('GET / hoa-thường lệch / đệm trắng -> 403 + audit, không upstream', async () => {
    const { id } = createSession(admin as never);
    const resGet = await baseBffGet(
      new NextRequest(
        'http://127.0.0.1:3533/api/base?action=User_SubmitRevisePassword&keyValue=u-target',
        { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
      ),
    );
    expect(resGet.status).toBe(403);
    for (const action of [
      'user_submitrevisepassword',
      ' User_SubmitRevisePassword ',
    ]) {
      const res = await post(admin, action, {
        keyValue: 'u-target',
        userPassword: SECRET,
      });
      expect(res.status, action).toBe(403);
      expect(await res.text()).not.toContain(SECRET);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(3);
    expect(
      auditLines.every((l) => l.outcome === 'denied_method_or_case_403'),
    ).toBe(true);
  });
});
