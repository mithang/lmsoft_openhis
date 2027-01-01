import { describe, expect, it, vi } from 'vitest';
import { revokeSsoToken, validateSsoToken } from '@/lib/sso-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 50 S1 (residual vòng 49): vòng 49 quét phiên cùng
 * người khi đăng xuất bằng danh tính đọc từ token còn sống
 * trong Redis trước DEL. Token đã mất khỏi Redis trước lúc
 * đăng xuất (hết hạn trượt 30 phút khi người dùng chỉ thao
 * tác ở phiên trực tiếp, bị đá SIDELINED, hay Redis lỗi đọc)
 * thì không còn danh tính để quét, phiên đăng nhập trực
 * tiếp cùng người trong cổng này sống sót tới trần tuyệt
 * đối 12 giờ dù người dùng đã bấm đăng xuất.
 *
 * Nay validateSsoToken thành công ghi nhớ danh tính đã
 * chứng minh theo vân tay token (chỉ userId/userCode, trần
 * như các bảng vòng 45–48); revoke không đọc được operator
 * từ Redis thì quét theo danh tính đã chứng minh đó. Token
 * chưa từng validate trong tiến trình này vẫn không quét
 * (giữ nguyên vòng 49). Danh tính ghi nhớ bị tiêu thụ ngay
 * lần revoke đầu: trình lại token chết không giết được
 * phiên đăng nhập lại hợp lệ sau đăng xuất.
 */

function redisOperator(userId: string, userCode: string): string {
  return JSON.stringify({
    UserId: userId,
    UserCode: userCode,
    UserName: 'Người kiểm thử',
    OrganizeId: 'org-1',
    TopOrganizeId: 'org-1',
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
    del: vi.fn().mockResolvedValue(1),
  };
}

describe('mrqc-r50-s1 đăng xuất quét phiên cùng người cả khi token đã mất khỏi Redis', () => {
  it('token hết hạn khỏi Redis sau khi đã validate: phiên trực tiếp cùng người vẫn bị hủy', async () => {
    const token = 'c1111111-2222-4333-8444-555555555501';
    const raw = redisOperator('user-r50-a', '000501');
    await expect(validateSsoToken(token, fakeRedis(raw))).resolves.toMatchObject({
      userId: 'user-r50-a',
    });
    // Phiên trực tiếp ở máy khác, không gắn token này.
    const direct = createSession({ userId: 'user-r50-a', userCode: '000501' });
    const otherUser = createSession({ userId: 'user-r50-b', userCode: '000502' });
    try {
      // Token đã hết hạn: GET rỗng.
      const client = fakeRedis(null);
      await expect(revokeSsoToken(token, client)).resolves.toBe(true);
      expect(client.del).toHaveBeenCalledWith(`OHIS:${token}`);
      expect(getSession(direct.id)).toBeNull();
      expect(getSession(otherUser.id)?.userId).toBe('user-r50-b');
    } finally {
      destroySession(direct.id);
      destroySession(otherUser.id);
    }
  });

  it('token bị đá SIDELINED sau khi đã validate: vẫn quét theo danh tính đã chứng minh', async () => {
    const token = 'c1111111-2222-4333-8444-555555555502';
    const raw = redisOperator('user-r50-c', '000503');
    await validateSsoToken(token, fakeRedis(raw));
    const direct = createSession({ userId: 'user-r50-c', userCode: '000503' });
    try {
      await expect(revokeSsoToken(token, fakeRedis('SIDELINED'))).resolves.toBe(
        true,
      );
      expect(getSession(direct.id)).toBeNull();
    } finally {
      destroySession(direct.id);
    }
  });

  it('Redis lỗi đọc lúc đăng xuất: vẫn quét theo danh tính đã chứng minh và DEL', async () => {
    const token = 'c1111111-2222-4333-8444-555555555503';
    const raw = redisOperator('user-r50-d', '000504');
    await validateSsoToken(token, fakeRedis(raw));
    const direct = createSession({ userId: 'user-r50-d', userCode: '000504' });
    try {
      const client = {
        get: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
        del: vi.fn().mockResolvedValue(1),
      };
      await expect(revokeSsoToken(token, client)).resolves.toBe(true);
      expect(client.del).toHaveBeenCalledWith(`OHIS:${token}`);
      expect(getSession(direct.id)).toBeNull();
    } finally {
      destroySession(direct.id);
    }
  });

  it('danh tính ghi nhớ bị tiêu thụ ở lần revoke đầu: token chết trình lại không giết phiên đăng nhập lại', async () => {
    const token = 'c1111111-2222-4333-8444-555555555504';
    const raw = redisOperator('user-r50-e', '000505');
    await validateSsoToken(token, fakeRedis(raw));
    const direct = createSession({ userId: 'user-r50-e', userCode: '000505' });
    let relogin: ReturnType<typeof createSession> | null = null;
    try {
      await expect(revokeSsoToken(token, fakeRedis(null))).resolves.toBe(true);
      expect(getSession(direct.id)).toBeNull();
      // Đăng nhập lại hợp lệ sau đăng xuất; ai đó trình lại
      // cookie token chết cũ không được giết phiên mới này.
      relogin = createSession({ userId: 'user-r50-e', userCode: '000505' });
      await expect(revokeSsoToken(token, fakeRedis(null))).resolves.toBe(true);
      expect(getSession(relogin.id)?.userId).toBe('user-r50-e');
    } finally {
      destroySession(direct.id);
      if (relogin) destroySession(relogin.id);
    }
  });

  it('token chưa từng validate trong tiến trình này: phiên trực tiếp giữ nguyên như vòng 49', async () => {
    const token = 'c1111111-2222-4333-8444-555555555505';
    const direct = createSession({ userId: 'user-r50-f', userCode: '000506' });
    try {
      await expect(revokeSsoToken(token, fakeRedis(null))).resolves.toBe(true);
      expect(getSession(direct.id)?.userId).toBe('user-r50-f');
    } finally {
      destroySession(direct.id);
    }
  });
});
