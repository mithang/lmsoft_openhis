import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 73 S1 (residual vòng 72): adopt SSO (normalizeOperator)
 * và switch-org (switchOrgOperator) đã chuẩn hóa trường danh
 * tính vô hướng của operator tại cửa nạp phiên, nhưng cửa đăng
 * nhập trực tiếp còn nạp thô kết quả CheckPwd vào createSession:
 * userId/userCode/userName lấy thẳng id/account, topOrganizeId
 * lấy thẳng — đệm khoảng trắng/ký tự vô hình hai đầu nằm nguyên
 * trong snapshot (consumer chỉ trim() khớp trượt hồ sơ/cơ sở
 * thật), topOrganizeId trắng toàn bộ hay bẩn ký tự vô hình giữa
 * chuỗi cũng nằm trong snapshot như mã tổ chức lookalike, và
 * thân phản hồi trả id/account thô lệch snapshot.
 * Nay cùng luật vòng 72 bằng helper dùng chung trong
 * user-token: trường chính userId/userCode chỉ bỏ đệm hai đầu
 * (edgeTrimmedIdentityFieldOrNull — bẩn giữa chuỗi giữ nguyên
 * để chốt 401 vòng 8/16 và hasOperatorIdentity vòng 15 vẫn từ
 * chối cả phiên, không lặng lẽ bỏ trường bẩn mint bằng trường
 * còn lại), trường phụ userName/topOrganizeId trắng/bẩn giữa
 * chuỗi thành null fail-closed (normalizedIdentityFieldOrNull,
 * không strip giữa chuỗi gộp lookalike thành mã thật). Giá trị
 * sạch, khoảng trắng giữa chuỗi và dấu tiếng Việt dạng kết hợp
 * giữ nguyên văn. Mock CheckPwd, không gọi upstream thật.
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { getSession, SESSION_COOKIE } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';

function loginReq() {
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: '000000', password: 'mat-khau' }),
  });
}

function mockCheckPwd(user: { id: string; account: string; topOrganizeId: string }) {
  vi.mocked(checkPwd).mockResolvedValue(user as never);
}

function sessionFrom(res: Response) {
  const cookie = res.headers.get('set-cookie') ?? '';
  expect(cookie).toContain(`${SESSION_COOKIE}=`);
  const value = cookie.split(';')[0].split('=').slice(1).join('=');
  return getSession(value);
}

describe('mrqc r73 s1 — đăng nhập trực tiếp chuẩn hóa trường danh tính vô hướng', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đệm khoảng trắng/vô hình hai đầu bị bỏ ở userId/userCode/userName/topOrganizeId và thân phản hồi', async () => {
    mockCheckPwd({
      id: ' \u200bu-r73 ',
      account: '\ufeffacc-r73\u200b',
      topOrganizeId: ' org-top-r73 ',
    });
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(200);
    const stored = sessionFrom(res);
    expect(stored?.userId).toBe('u-r73');
    expect(stored?.userCode).toBe('acc-r73');
    expect(stored?.userName).toBe('acc-r73');
    expect(stored?.topOrganizeId).toBe('org-top-r73');
    const body = (await res.json()) as {
      ok: boolean;
      user: { userCode: string; userId: string };
    };
    expect(body.ok).toBe(true);
    expect(body.user.userId).toBe('u-r73');
    expect(body.user.userCode).toBe('acc-r73');
  });

  it('topOrganizeId trắng toàn bộ thành null fail-closed, phiên vẫn mint bằng danh tính chính sạch', async () => {
    for (const topOrganizeId of ['   ', '\u200b\ufeff']) {
      mockCheckPwd({ id: 'u-r73', account: 'acc-r73', topOrganizeId });
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(200);
      const stored = sessionFrom(res);
      expect(stored?.userId).toBe('u-r73');
      expect(stored?.topOrganizeId).toBeNull();
    }
  });

  it('topOrganizeId bẩn giữa chuỗi thành null, không strip gộp lookalike thành mã tổ chức thật', async () => {
    for (const topOrganizeId of ['org\u200btop-r73', ' org\u202etop-r73 ']) {
      mockCheckPwd({ id: 'u-r73', account: 'acc-r73', topOrganizeId });
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(200);
      const stored = sessionFrom(res);
      expect(stored?.userCode).toBe('acc-r73');
      expect(stored?.topOrganizeId).toBeNull();
    }
  });

  it('id/account bẩn giữa chuỗi vẫn 401 fail-closed kể cả khi kẹp đệm hai đầu, không mint, không Set-Cookie', async () => {
    for (const user of [
      { id: ' u\u200br73 ', account: 'acc-r73', topOrganizeId: 'org-top-r73' },
      { id: 'u-r73', account: ' acc\u202er73 ', topOrganizeId: 'org-top-r73' },
    ]) {
      mockCheckPwd(user);
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok).toBe(false);
      expect(body.error).toBe('Tên đăng nhập hoặc mật khẩu không đúng');
    }
  });

  it('id/account trắng toàn bộ vẫn 401, không mint bằng trường còn lại sạch', async () => {
    for (const user of [
      { id: '   ', account: 'acc-r73', topOrganizeId: 'org-top-r73' },
      { id: 'u-r73', account: '\u200b', topOrganizeId: 'org-top-r73' },
    ]) {
      mockCheckPwd(user);
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });

  it('giá trị sạch giữ nguyên văn, dấu kết hợp và khoảng trắng giữa chuỗi không đổi', async () => {
    // Dấu tiếng Việt dạng kết hợp (e + mũ + nặng) là nội dung thật.
    const account = 'Nguye\u0302\u0323n Văn R73';
    mockCheckPwd({ id: 'u-r73-ok', account: ` ${account} `, topOrganizeId: 'org-top-r73' });
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(200);
    const stored = sessionFrom(res);
    expect(stored?.userId).toBe('u-r73-ok');
    expect(stored?.userCode).toBe(account);
    expect(stored?.userName).toBe(account);
    expect(stored?.topOrganizeId).toBe('org-top-r73');
  });
});
