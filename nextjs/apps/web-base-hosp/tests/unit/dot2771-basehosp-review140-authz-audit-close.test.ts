import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2771 review140 slice2 (X-07 chốt gate 20 action,
 * decisions-vn-group34 mục 3: gate admin bộ ba + "audit log mọi
 * lần gọi (kể cả bị 403)"). Kiểm lại gate dot-2764 tìm 3 lỗ
 * audit (gate chặn đúng nhưng vết audit thiếu/sai):
 * 1. Biến thể hoa-thường/đệm trắng + GET của 20 action rơi vào
 *    403 allowlist generic, KHÔNG audit, không kind
 *    FORBIDDEN_ADMIN_ONLY (A346 đã chốt mẫu này dot-2764, 20
 *    action chưa) — probe bypass không để vết.
 * 2. Chưa login (401) / phiên thiếu cơ sở (403 NO_ORGANIZE)
 *    gọi 20 action + A346 không audit — probe không phiên là
 *    lần gọi nhạy cảm nhất cần vết IP.
 * 3. Audit outcome 'allowed' ghi TRƯỚC validator/upstream nên
 *    admin invalid payload (400) hay upstream lỗi (502) vẫn
 *    audit 'allowed' — sai lệch kết quả, không phân biệt được
 *    ghi thành công thật. Nay audit 1 dòng duy nhất theo kết
 *    quả cuối (allowed_success/validation_400/upstream_502).
 * Fake user/admin, callBase + authority mock: không login thật,
 * không upstream/DB ghi.
 */

const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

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
const noOrgAdmin = {
  userId: 'u-noorg',
  userCode: 'noorg01',
  userName: 'Thieu co so',
  isAdministrator: true,
};

function post(
  operator: Record<string, unknown> | null,
  action: string,
  body: Record<string, unknown> = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    'x-forwarded-for': '10.0.0.9, 10.0.0.1',
  };
  if (operator) {
    headers.cookie = `${SESSION_COOKIE}=${createSession(operator as never).id}`;
  }
  return baseBffPost(
    new NextRequest('http://127.0.0.1:3533/api/base', {
      method: 'POST',
      body: JSON.stringify({ action, ...body }),
      headers,
    }),
  );
}

function get(
  operator: Record<string, unknown> | null,
  action: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    'x-forwarded-for': '10.0.0.9, 10.0.0.1',
  };
  if (operator) {
    headers.cookie = `${SESSION_COOKIE}=${createSession(operator as never).id}`;
  }
  return baseBffGet(
    new NextRequest(
      `http://127.0.0.1:3533/api/base?action=${encodeURIComponent(action)}`,
      { headers },
    ),
  );
}

let auditLines: Record<string, unknown>[] = [];
let infoSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ message: 'ok' });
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

describe('dot-2771 X-07 chốt audit gate 20 action', () => {
  it('GET đúng tên cả 20 (admin lẫn không-admin) -> 403 FORBIDDEN_ADMIN_ONLY + audit denied_method_or_case, không upstream', async () => {
    for (const operator of [nonAdmin, admin]) {
      auditLines = [];
      for (const action of SENSITIVE_20) {
        const res = await get(operator, action);
        expect(res.status, `${operator.userId} GET ${action}`).toBe(403);
        const json = (await res.json()) as { kind?: string };
        expect(json.kind, `${operator.userId} GET ${action}`).toBe(
          'FORBIDDEN_ADMIN_ONLY',
        );
      }
      expect(auditLines).toHaveLength(20);
      for (const [i, line] of auditLines.entries()) {
        expect(line.action).toBe(SENSITIVE_20[i]);
        expect(line.outcome).toBe('denied_method_or_case_403');
        expect(line.actorUserId).toBe(operator.userId);
        expect(line.ip).toBe('10.0.0.9');
      }
    }
    expect(callBaseMock).not.toHaveBeenCalled();
  });

  it('POST biến thể hoa-thường/đệm trắng cả 20 -> 403 FORBIDDEN_ADMIN_ONLY + audit tên chuẩn, không upstream', async () => {
    for (const action of SENSITIVE_20) {
      const res = await post(nonAdmin, ` ${action.toLowerCase()} `, {});
      expect(res.status, action).toBe(403);
      const json = (await res.json()) as { kind?: string };
      expect(json.kind, action).toBe('FORBIDDEN_ADMIN_ONLY');
    }
    // Admin gọi biến thể cũng bị chặn như A346 (chỉ POST đúng tên).
    const resAdmin = await post(admin, 'role_submitform', {});
    expect(resAdmin.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(21);
    for (const [i, line] of auditLines.entries()) {
      expect(line.action).toBe(
        i < 20 ? SENSITIVE_20[i] : 'Role_SubmitForm',
      );
      expect(line.outcome).toBe('denied_method_or_case_403');
    }
  });

  it('chưa login gọi cả 20 + A346 -> 401 + audit denied_401 kèm IP, không upstream', async () => {
    for (const action of [...SENSITIVE_20, 'User_SubmitRevisePassword']) {
      const res = await post(null, action, {});
      expect(res.status, action).toBe(401);
    }
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(21);
    for (const line of auditLines) {
      expect(line.outcome).toBe('denied_401');
      expect(line.actorUserId).toBe('');
      expect(line.ip).toBe('10.0.0.9');
    }
    expect(auditLines.map((l) => l.action)).toEqual([
      ...SENSITIVE_20,
      'User_SubmitRevisePassword',
    ]);
  });

  it('phiên thiếu cơ sở gọi action nhạy cảm -> 403 + audit denied_no_organize, không upstream', async () => {
    const res = await post(noOrgAdmin, 'Role_SubmitForm', {});
    expect(res.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0]).toMatchObject({
      action: 'Role_SubmitForm',
      outcome: 'denied_no_organize_403',
      actorUserId: 'u-noorg',
      ip: '10.0.0.9',
    });
  });

  it('admin invalid payload -> 400 + audit validation_400 (không còn allowed trước validator)', async () => {
    const res = await post(admin, 'Role_SubmitForm', {});
    expect(res.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0]).toMatchObject({
      action: 'Role_SubmitForm',
      outcome: 'validation_400',
      actorUserId: 'u-admin',
    });
  });

  it('admin payload hợp lệ upstream ok -> 200 + audit allowed_success duy nhất', async () => {
    const res = await post(admin, 'User_DisabledAccount', {
      keyValue: 'u-target',
    });
    expect(res.status).toBe(200);
    expect(callBaseMock).toHaveBeenCalledTimes(1);
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0]).toMatchObject({
      action: 'User_DisabledAccount',
      outcome: 'allowed_success',
      actorUserId: 'u-admin',
    });
  });

  it('admin upstream lỗi -> 502 + audit upstream_502 (không allowed)', async () => {
    callBaseMock.mockRejectedValue(new Error('upstream down'));
    const res = await post(admin, 'User_DisabledAccount', {
      keyValue: 'u-target',
    });
    expect(res.status).toBe(502);
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0]).toMatchObject({
      action: 'User_DisabledAccount',
      outcome: 'upstream_502',
      actorUserId: 'u-admin',
    });
  });

  it('không-admin POST đúng tên vẫn 403 denied_403 như dot-2764; action thường không audit', async () => {
    const res = await post(nonAdmin, 'Module_DeleteForm', {
      keyValue: 'm-1',
    });
    expect(res.status).toBe(403);
    expect((await res.json()).kind).toBe('FORBIDDEN_ADMIN_ONLY');
    const resMaster = await post(nonAdmin, 'SysNation_SubmitForm', {});
    expect(resMaster.status).toBe(400);
    const resGetMaster = await get(nonAdmin, 'SysNation_SubmitForm');
    expect(resGetMaster.status).toBe(403);
    expect(callBaseMock).not.toHaveBeenCalled();
    expect(auditLines).toHaveLength(1);
    expect(auditLines[0].outcome).toBe('denied_403');
  });
});
