import { describe, expect, it, vi } from 'vitest';
import {
  resolveSsoAdoptSession,
  revokeSsoToken,
} from '@/lib/sso-adopt';
import { destroySession, getSession } from '@/lib/session';

/**
 * Vòng 47 S1 (residual vòng 45–46): bảng liên kết token SSO ->
 * phiên BFF mới có trần số token (10.000) nhưng tập phiên của
 * MỘT token không có trần và không bao giờ được dọn khi phiên
 * chết/hết hạn/bị hủy đường khác. Cùng một token adopt lặp lại
 * không kèm cookie phiên (bản sao cookie SSO, vòng lặp adopt)
 * mint phiên mới mỗi lần nên tập liên kết phình vô hạn theo số
 * lần adopt — store phiên đã có trần LRU 10.000 nhưng id phiên
 * chết vẫn nằm mãi trong tập, bộ nhớ tiến trình phình tới khi
 * chết và mọi phiên mất theo, revoke cũng phải duyệt tập khổng
 * lồ. Nay mỗi token giữ tối đa 32 phiên liên kết: vượt trần thì
 * hủy phiên liên kết lâu không được gắn lại nhất (như LRU của
 * store phiên) thay vì chỉ bỏ liên kết — bỏ liên kết lặng lẽ sẽ
 * để phiên đó sống sót qua revoke, mở lại lỗ vòng 45. Phiên
 * được adopt-keep gắn lại thì tính là mới hoạt động. Thu hồi
 * token vẫn hủy toàn bộ phiên liên kết còn lại.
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

async function adoptMany(
  token: string,
  raw: string,
  count: number,
): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const result = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: token,
      client: fakeRedis(raw),
    });
    if (result.kind !== 'adopted') throw new Error('unreachable');
    ids.push(result.sessionId);
  }
  return ids;
}

describe('mrqc-r47-s1 trần phiên liên kết cho một token SSO', () => {
  it('adopt 40 lần cùng token: 8 phiên cũ nhất bị hủy, 32 phiên mới nhất sống, revoke hủy hết phần còn lại', async () => {
    const token = 'c1111111-2222-4333-8444-555555554701';
    const otherToken = 'c1111111-2222-4333-8444-555555554702';
    const raw = redisOperator('user-r47-a', '000471');
    const ids = await adoptMany(token, raw, 40);
    const other = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: otherToken,
      client: fakeRedis(redisOperator('user-r47-b', '000472')),
    });
    if (other.kind !== 'adopted') throw new Error('unreachable');
    try {
      for (const id of ids.slice(0, 8)) {
        expect(getSession(id)).toBeNull();
      }
      for (const id of ids.slice(8)) {
        expect(getSession(id)?.userId).toBe('user-r47-a');
      }
      await expect(revokeSsoToken(token, fakeRedis(raw))).resolves.toBe(true);
      for (const id of ids.slice(8)) {
        expect(getSession(id)).toBeNull();
      }
      expect(getSession(other.sessionId)?.userId).toBe('user-r47-b');
    } finally {
      for (const id of ids) destroySession(id);
      destroySession(other.sessionId);
    }
  });

  it('phiên được adopt-keep gắn lại tính là mới hoạt động, không bị loại trước phiên cũ hơn', async () => {
    const token = 'c1111111-2222-4333-8444-555555554703';
    const raw = redisOperator('user-r47-c', '000473');
    const ids = await adoptMany(token, raw, 32);
    try {
      const kept = await resolveSsoAdoptSession({
        sessionId: ids[0],
        ssoToken: token,
        client: fakeRedis(raw),
      });
      expect(kept.kind).toBe('keep');
      const extra = await adoptMany(token, raw, 1);
      ids.push(...extra);
      // Phiên thứ hai là lâu không hoạt động nhất sau khi phiên
      // đầu vừa được gắn lại — nó bị hủy, phiên đầu vẫn sống.
      expect(getSession(ids[1])).toBeNull();
      expect(getSession(ids[0])?.userId).toBe('user-r47-c');
      expect(getSession(extra[0])?.userId).toBe('user-r47-c');
    } finally {
      for (const id of ids) destroySession(id);
      await revokeSsoToken(token, fakeRedis(null));
    }
  });
});
