import { describe, expect, it, vi } from 'vitest';
import { revokeSsoToken } from '@/lib/sso-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 49 S1 (residual vòng 48: phiên BFF liên cổng khi đăng
 * xuất): trong chính cổng này, revokeSsoToken mới hủy phiên
 * liên kết với đúng token bị thu hồi. Phiên của cùng người
 * nhưng không gắn token đó — đăng nhập trực tiếp bằng mật
 * khẩu ở máy/tab khác, hoặc adopt từ một token SSO khác của
 * cùng người — vẫn sống theo trượt tới trần tuyệt đối 12 giờ
 * sau khi người dùng đã đăng xuất, dù token trình kèm còn
 * sống trong Redis và chứng minh được chủ token là ai.
 *
 * Nay trước khi DEL, revoke đọc operator của token trong
 * Redis (chưa xóa nên còn đọc được) và hủy mọi phiên BFF
 * của đúng người đó trong cổng này, không chỉ phiên liên
 * kết. Token không còn trong Redis (GET rỗng/SIDELINED/lỗi
 * đọc) thì không có danh tính đã chứng minh nên giữ nguyên
 * hành vi cũ: chỉ hủy phiên liên kết, không đá oan phiên
 * trực tiếp (vòng 32/45). Phiên cổng khác vẫn là residual:
 * store/tiến trình riêng, không chạm được từ đây.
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

describe('mrqc-r49-s1 đăng xuất hủy mọi phiên cùng người trong cổng này', () => {
  it('phiên đăng nhập trực tiếp chưa gắn token vẫn bị hủy khi token còn sống trong Redis', async () => {
    const token = 'b1111111-2222-4333-8444-555555555501';
    const raw = redisOperator('user-r49-a', '000491');
    // Phiên trực tiếp (mật khẩu) ở máy khác: chưa từng adopt-keep
    // với token này nên không nằm trong bảng liên kết.
    const direct = createSession({ userId: 'user-r49-a', userCode: '000491' });
    const otherUser = createSession({ userId: 'user-r49-b', userCode: '000492' });
    try {
      const client = fakeRedis(raw);
      await expect(revokeSsoToken(token, client)).resolves.toBe(true);
      expect(client.del).toHaveBeenCalledWith(`OHIS:${token}`);
      expect(getSession(direct.id)).toBeNull();
      expect(getSession(otherUser.id)?.userId).toBe('user-r49-b');
    } finally {
      destroySession(direct.id);
      destroySession(otherUser.id);
    }
  });

  it('trùng userCode nhưng khác userId là người khác: không bị hủy oan', async () => {
    const token = 'b1111111-2222-4333-8444-555555555502';
    const raw = redisOperator('user-r49-c', '000493');
    const sameCodeOtherId = createSession({
      userId: 'user-r49-d',
      userCode: '000493',
    });
    // Phiên chỉ có userCode (hợp đồng một trường thật) trùng mã
    // với chủ token thì thuộc về chủ token.
    const codeOnly = createSession({ userCode: '000493' });
    try {
      await expect(revokeSsoToken(token, fakeRedis(raw))).resolves.toBe(true);
      expect(getSession(sameCodeOtherId.id)?.userId).toBe('user-r49-d');
      expect(getSession(codeOnly.id)).toBeNull();
    } finally {
      destroySession(sameCodeOtherId.id);
      destroySession(codeOnly.id);
    }
  });

  it('token không còn trong Redis: không danh tính đã chứng minh, phiên trực tiếp giữ nguyên', async () => {
    const token = 'b1111111-2222-4333-8444-555555555503';
    const direct = createSession({ userId: 'user-r49-e', userCode: '000495' });
    try {
      await expect(revokeSsoToken(token, fakeRedis(null))).resolves.toBe(true);
      expect(getSession(direct.id)?.userId).toBe('user-r49-e');
      await expect(
        revokeSsoToken(
          'b1111111-2222-4333-8444-555555555504',
          fakeRedis('SIDELINED'),
        ),
      ).resolves.toBe(true);
      expect(getSession(direct.id)?.userId).toBe('user-r49-e');
    } finally {
      destroySession(direct.id);
    }
  });

  it('đọc Redis lỗi: vẫn DEL token và trả true, không kẹt đăng xuất', async () => {
    const token = 'b1111111-2222-4333-8444-555555555505';
    const direct = createSession({ userId: 'user-r49-f', userCode: '000496' });
    try {
      const client = {
        get: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
        del: vi.fn().mockResolvedValue(1),
      };
      await expect(revokeSsoToken(token, client)).resolves.toBe(true);
      expect(client.del).toHaveBeenCalledWith(`OHIS:${token}`);
      // Không đọc được danh tính thì không quét theo người —
      // phiên trực tiếp giữ nguyên như hành vi cũ.
      expect(getSession(direct.id)?.userId).toBe('user-r49-f');
    } finally {
      destroySession(direct.id);
    }
  });
});
