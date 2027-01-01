import { describe, expect, it, vi } from 'vitest';
import {
  resolveSsoAdoptSession,
  revokeSsoToken,
} from '@/lib/sso-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 45 S1 (residual vòng 41): đăng xuất hủy khóa Redis
 * `OHIS:<token>` và phiên BFF trình kèm, nhưng phiên BFF anh em
 * đã mint từ CÙNG token SSO trong chính cổng này (bản sao cookie
 * SSO ở máy/tab khác adopt trước khi đăng xuất, hay phiên trực
 * tiếp đã được adopt-keep đối chiếu cùng người với token đó)
 * vẫn sống theo trượt tới trần tuyệt đối 12 giờ — thu hồi token
 * không chạm được chúng, đúng người vừa đăng xuất vẫn vào được
 * không cần mật khẩu. Adopt đua với đăng xuất (validate đọc
 * Redis xong trước DEL) còn mint được phiên mới sau khi token
 * đã bị thu hồi.
 *
 * Nay sso-adopt ghi nhận liên kết token (băm SHA-256, không giữ
 * token thô) -> các phiên BFF mint/keep-đã-validate từ token đó
 * trong tiến trình này; revokeSsoToken hủy toàn bộ phiên liên
 * kết ngay tại chỗ (kể cả khi DEL Redis lỗi) và ghi dấu thu hồi
 * để adopt trình lại token đó không mint/keep phiên liên kết
 * nữa. Phiên của token khác và phiên trực tiếp chưa từng gắn
 * với token bị thu hồi giữ nguyên (luật vòng 32: SSO chết không
 * đá oan đăng nhập trực tiếp). Residual còn lại: phiên BFF ở
 * cổng khác là store/tiến trình riêng, vẫn sống tới hết
 * idle/trần của cổng đó.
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

describe('mrqc-r45-s1 thu hồi token SSO hủy phiên BFF anh em cùng token', () => {
  it('hai phiên mint từ cùng token: revoke hủy cả hai, phiên token khác sống', async () => {
    const token = 'a1111111-2222-4333-8444-555555555501';
    const otherToken = 'a1111111-2222-4333-8444-555555555502';
    const raw = redisOperator('user-r45-a', '000451');
    const first = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    const second = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    const other = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: fakeRedis(redisOperator('user-r45-b', '000452')),
    });
    if (first.kind !== 'adopted' || second.kind !== 'adopted' || other.kind !== 'adopted') {
      throw new Error('unreachable');
    }
    try {
      expect(getSession(first.sessionId)?.userId).toBe('user-r45-a');
      expect(getSession(second.sessionId)?.userId).toBe('user-r45-a');
      await expect(
        revokeSsoToken(token, fakeRedis(raw)),
      ).resolves.toBe(true);
      expect(getSession(first.sessionId)).toBeNull();
      expect(getSession(second.sessionId)).toBeNull();
      expect(getSession(other.sessionId)?.userId).toBe('user-r45-b');
    } finally {
      destroySession(first.sessionId);
      destroySession(second.sessionId);
      destroySession(other.sessionId);
    }
  });

  it('phiên trực tiếp đã adopt-keep cùng người với token: revoke hủy cả phiên đó', async () => {
    const token = 'a1111111-2222-4333-8444-555555555503';
    const direct = createSession({ userId: 'user-r45-c', userCode: '000453' });
    try {
      const kept = await resolveSsoAdoptSession({
        sessionId: direct.id,
        ssoToken: token,
        client: fakeRedis(redisOperator('user-r45-c', '000453')),
      });
      expect(kept.kind).toBe('keep');
      await revokeSsoToken(token, fakeRedis(null));
      expect(getSession(direct.id)).toBeNull();
    } finally {
      destroySession(direct.id);
    }
  });

  it('adopt trình lại token đã thu hồi không mint phiên mới (đua đăng xuất)', async () => {
    const token = 'a1111111-2222-4333-8444-555555555504';
    const raw = redisOperator('user-r45-d', '000454');
    await revokeSsoToken(token, fakeRedis(raw));
    // Redis giả vẫn trả operator: mô phỏng validate đã đọc xong
    // trước DEL, hoặc bản sao Redis chưa kịp xóa khóa.
    const result = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    expect(result.kind).toBe('login');
  });

  it('DEL Redis lỗi: vẫn hủy phiên anh em tại chỗ, trả false như cũ', async () => {
    const token = 'a1111111-2222-4333-8444-555555555505';
    const raw = redisOperator('user-r45-e', '000455');
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    if (adopted.kind !== 'adopted') throw new Error('unreachable');
    try {
      const redisDown = {
        del: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
      };
      await expect(revokeSsoToken(token, redisDown)).resolves.toBe(false);
      expect(getSession(adopted.sessionId)).toBeNull();
    } finally {
      destroySession(adopted.sessionId);
    }
  });

  it('phiên trực tiếp chưa gắn token bị thu hồi: keep như SSO chết (vòng 32)', async () => {
    const token = 'a1111111-2222-4333-8444-555555555506';
    const direct = createSession({ userId: 'user-r45-f', userCode: '000456' });
    try {
      await revokeSsoToken(token, fakeRedis(null));
      const result = await resolveSsoAdoptSession({
        sessionId: direct.id,
        ssoToken: token,
        client: fakeRedis(redisOperator('user-r45-f', '000456')),
      });
      expect(result.kind).toBe('keep');
      expect(getSession(direct.id)?.userId).toBe('user-r45-f');
    } finally {
      destroySession(direct.id);
    }
  });

  it('token sai dạng GUID: revoke không hủy phiên nào, trả false', async () => {
    const direct = createSession({ userId: 'user-r45-g', userCode: '000457' });
    try {
      const client = fakeRedis(null);
      await expect(revokeSsoToken('khong-phai-guid', client)).resolves.toBe(false);
      expect(client.del).not.toHaveBeenCalled();
      expect(getSession(direct.id)?.userId).toBe('user-r45-g');
    } finally {
      destroySession(direct.id);
    }
  });
});
