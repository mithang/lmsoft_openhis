import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 18 S3 (mục 44 UserOrgChoose PARTIAL + 45 SwithOrg MISSING):
 * trước đây /chon-co-so chỉ hiển thị cơ sở hiện tại, không có thao
 * tác chuyển cơ sở phía Next.js. Nay:
 * - Danh sách cơ sở chọn được lấy từ backend theo liên kết nhân
 *   viên của chính tài khoản (GetMedicalOrganizeListByUserId —
 *   mẫu gốc GetMedicalOrganizeListByUserId), không phải OrgList
 *   toàn bộ cơ sở dưới cơ sở gốc.
 * - POST /api/auth/switch-org {dstnOrgId} gọi BaseAPI
 *   api/login/SwithOrg (BuildLoginStatusOpr(userId, dstnOrgId)
 *   phía backend kiểm staff thuộc cơ sở đích + nạp vai trò/khoa
 *   theo cơ sở đích), rồi cập nhật operator trong chính phiên
 *   BFF hiện tại (không mint phiên mới, không đụng cookie SSO/
 *   Redis) với organizeId = topOrganizeId = cơ sở đích để
 *   envelope + tham số dữ liệu của mọi route đi theo cơ sở mới.
 * - Backend từ chối (không có staff ở cơ sở đích) hoặc operator
 *   trả về lệch user/cơ sở đích thì phiên giữ nguyên cơ sở cũ.
 */
const calls = vi.hoisted(() => ({
  base: [] as Array<{ path: string; organizeId: unknown; data: unknown }>,
  switchMode: 'ok' as 'ok' | 'mismatch-org' | 'reject',
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: { OrganizeId?: unknown; Data?: unknown },
    ): Promise<unknown> {
      if (path === '/api/Auth/GetUserToken') {
        const data = body.Data as { TopOrganizeId: string };
        const exp = Math.floor(Date.now() / 1000) + 3600;
        const payload = Buffer.from(
          JSON.stringify({ exp, org: data.TopOrganizeId }),
        ).toString('base64url');
        return { Token: `header.${payload}.sig` };
      }
      calls.base.push({ path, organizeId: body.OrganizeId, data: body.Data });
      if (path === '/api/organize/GetMedicalOrganizeListByUserId') {
        return [
          { organizeId: 'org-a', topOrganizeId: 'org-top', code: 'A', name: 'Bệnh viện A', zt: '1' },
          { organizeId: 'org-b', topOrganizeId: 'org-top', code: 'B', name: 'Bệnh viện B', zt: '1' },
        ];
      }
      if (path === '/api/login/SwithOrg') {
        if (calls.switchMode === 'reject') {
          throw new Error('Chuyển đổi cơ sở y tế thất bại: tài khoản chưa liên kết nhân viên tại cơ sở đích');
        }
        return {
          userId: 'u-r18',
          userCode: '000000',
          userName: 'Nhân viên B',
          staffId: 'staff-b',
          rygh: 'NVB',
          departmentCode: 'KHOA-B',
          departmentName: 'Khoa B',
          organizeId: calls.switchMode === 'mismatch-org' ? 'org-khac' : 'org-b',
          topOrganizeId: 'org-top',
          roleIdList: ['role-b'],
          isHospAdministrator: false,
          needChooseOrgFlag: true,
          token: 'khong-duoc-luu-vao-phien',
          access_token: 'khong-duoc-luu-vao-phien',
        };
      }
      return [];
    }
  },
  ApiError: class extends Error {},
}));

import { getUserOrgList, switchOrgOperator } from '@/lib/baseapi';
import { createSession, getSession, updateSessionOperator } from '@/lib/session';
import { POST } from '@/app/api/auth/switch-org/route';

const operatorA = {
  userId: 'u-r18',
  userCode: '000000',
  userName: 'Nhân viên A',
  organizeId: 'org-a',
  topOrganizeId: 'org-a',
  roleIdList: ['role-a'],
};

function switchRequest(sessionId: string | null, body: unknown): NextRequest {
  return new NextRequest('http://127.0.0.1:3020/api/auth/switch-org', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(sessionId ? { cookie: `ohis_next_session_mrqc=${sessionId}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe('mrqc-r18-s3 chuyển cơ sở (mục 44/45)', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r18');
  });

  it('danh sách cơ sở theo user đi đúng endpoint + envelope cơ sở hiện tại', async () => {
    const orgs = await getUserOrgList(operatorA);
    expect(orgs.map((o) => o.organizeId)).toEqual(['org-a', 'org-b']);
    expect(calls.base.at(-1)).toEqual({
      path: '/api/organize/GetMedicalOrganizeListByUserId',
      organizeId: 'org-a',
      data: 'u-r18',
    });
  });

  it('switchOrgOperator: envelope/token theo cơ sở đích, operator chuẩn hóa phạm vi phiên, bỏ token', async () => {
    calls.switchMode = 'ok';
    const next = await switchOrgOperator(operatorA, 'org-b');
    expect(calls.base.at(-1)).toEqual({
      path: '/api/login/SwithOrg',
      organizeId: 'org-b',
      data: { UserId: 'u-r18', DstnOrgId: 'org-b' },
    });
    expect(next.organizeId).toBe('org-b');
    // topOrganizeId của phiên là trường phạm vi dữ liệu/envelope
    // hiện có của portal (login đặt từ Sys_User.TopOrganizeId,
    // mọi route lấy topOrganizeId làm OrganizeId) nên phải theo
    // cơ sở đích, không giữ cơ sở cấu hình backend trả về.
    expect(next.topOrganizeId).toBe('org-b');
    expect(next.roleIdList).toEqual(['role-b']);
    expect(next.departmentCode).toBe('KHOA-B');
    expect((next as Record<string, unknown>).token).toBeUndefined();
    expect((next as Record<string, unknown>).access_token).toBeUndefined();
    expect((next as Record<string, unknown>).needChooseOrgFlag).toBe(false);
  });

  it('operator backend trả lệch cơ sở đích thì từ chối, không cập nhật phiên', async () => {
    calls.switchMode = 'mismatch-org';
    await expect(switchOrgOperator(operatorA, 'org-b')).rejects.toThrow(/cơ sở/);
    calls.switchMode = 'ok';
  });

  it('updateSessionOperator thay operator tại chỗ, giữ nguyên id phiên; lệch danh tính bị từ chối', () => {
    const session = createSession({ ...operatorA });
    const ok = updateSessionOperator(session.id, {
      ...operatorA,
      organizeId: 'org-b',
      topOrganizeId: 'org-b',
      roleIdList: ['role-b'],
    });
    expect(ok).toBe(true);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-b');
    expect(getSession(session.id)?.roleIdList).toEqual(['role-b']);

    const bad = updateSessionOperator(session.id, {
      userId: 'u-khac',
      userCode: '999999',
      organizeId: 'org-c',
      topOrganizeId: 'org-c',
    });
    expect(bad).toBe(false);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-b');
    expect(updateSessionOperator('khong-ton-tai', { ...operatorA })).toBe(false);
  });

  it('POST switch-org: chưa đăng nhập 401, khóa lạ 400, thành công cập nhật phiên hiện tại', async () => {
    calls.switchMode = 'ok';
    expect((await POST(switchRequest(null, { dstnOrgId: 'org-b' }))).status).toBe(401);

    const session = createSession({ ...operatorA });
    expect(
      (await POST(switchRequest(session.id, { dstnOrgId: 'org-b', organizeId: 'org-c' }))).status,
    ).toBe(400);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-a');

    const res = await POST(switchRequest(session.id, { dstnOrgId: 'org-b' }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; data?: { organizeId?: string } };
    expect(json.ok).toBe(true);
    expect(json.data?.organizeId).toBe('org-b');
    const after = getSession(session.id);
    expect(after?.organizeId).toBe('org-b');
    expect(after?.topOrganizeId).toBe('org-b');
    expect(after?.roleIdList).toEqual(['role-b']);
    expect((after as Record<string, unknown>).token).toBeUndefined();
  });

  it('POST switch-org: backend từ chối thì phiên giữ cơ sở cũ', async () => {
    const session = createSession({ ...operatorA });
    calls.switchMode = 'reject';
    const res = await POST(switchRequest(session.id, { dstnOrgId: 'org-b' }));
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(getSession(session.id)?.topOrganizeId).toBe('org-a');
    calls.switchMode = 'ok';
  });

  it('backend bổ sung đúng hai endpoint + trang chọn cơ sở có thao tác chuyển thật', () => {
    const root = join(process.cwd(), '..', '..', '..');
    const loginController = readFileSync(
      join(root, 'Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/LoginController.cs'),
      'utf8',
    );
    const orgController = readFileSync(
      join(root, 'Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs'),
      'utf8',
    );
    const page = readFileSync(join(process.cwd(), 'src/app/chon-co-so/page.tsx'), 'utf8');
    expect(loginController).toContain('SwithOrg');
    expect(loginController).toContain('BuildLoginStatusOpr(request.Data.UserId.Trim(), dstnOrgId)');
    expect(orgController).toContain('GetMedicalOrganizeListByUserId');
    expect(page).toContain('getUserOrgList');
    expect(page).not.toContain('chưa hỗ trợ chuyển sang cơ sở khác');
  });
});
