import { describe, expect, it } from 'vitest';
import {
  resolveSsoAdoptSession,
  revokeSsoToken,
} from '@/lib/sso-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 48 S1 (residual vòng 45–47): bảng liên kết token SSO ->
 * phiên BFF có trần 10.000 token, nhưng khi chạm trần mục cũ
 * nhất chỉ bị XÓA LIÊN KẾT lặng lẽ — phiên của token đó vẫn
 * sống, nên đăng xuất thu hồi token sau đó không hủy được
 * phiên anh em nữa (đúng lỗ vòng 45 quay lại qua đường trần,
 * trái nguyên tắc vòng 47 cho trần mỗi token: loại bỏ phải hủy
 * phiên, không bỏ liên kết). Thứ tự loại bỏ cũng không phải
 * LRU: token được adopt-keep gắn lại nhiều lần vẫn nằm ở đầu
 * bảng theo lần gắn đầu tiên nên bị loại trước token lâu không
 * hoạt động. Nay gắn lại đưa token về cuối bảng (mới hoạt
 * động nhất) và mục bị loại theo trần bị hủy mọi phiên liên
 * kết như khi thu hồi — phiên bị loại đăng nhập/adopt lại như
 * hết hạn, không sống sót qua đăng xuất.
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
    get: async () => raw,
    expire: async () => 1,
    del: async () => 1,
  };
}

/** GUID dạng thật theo chỉ số — không phải credential thật. */
function tokenAt(index: number): string {
  return `d0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

describe('mrqc-r48-s1 trần 10.000 token của bảng liên kết token SSO', () => {
  it(
    'token cũ nhất bị loại theo trần: phiên liên kết bị hủy, không sống sót qua thu hồi token',
    async () => {
      const raw = redisOperator('user-r48-a', '000481');
      const client = fakeRedis(raw);
      // Phiên trực tiếp được adopt-keep gắn với token đầu tiên.
      const direct = createSession({ userId: 'user-r48-a', userCode: '000481' });
      const minted: string[] = [];
      try {
        const kept = await resolveSsoAdoptSession({
          sessionId: direct.id,
          ssoToken: tokenAt(0),
          client,
        });
        expect(kept.kind).toBe('keep');
        // Đổ đầy bảng tới đúng trần 10.000 token (token 1..9999
        // adopt mint phiên mới), chạm phiên trực tiếp định kỳ
        // để nó vẫn là phiên đang hoạt động trong store phiên —
        // chỉ bảng liên kết là không ghi nhận hoạt động đó.
        for (let i = 1; i < 10_000; i++) {
          const result = await resolveSsoAdoptSession({
            sessionId: null,
            ssoToken: tokenAt(i),
            client,
          });
          if (result.kind !== 'adopted') throw new Error('unreachable');
          minted.push(result.sessionId);
          if (i % 1_000 === 0) {
            expect(getSession(direct.id)?.userId).toBe('user-r48-a');
          }
        }
        expect(getSession(direct.id)?.userId).toBe('user-r48-a');
        // Token thứ 10.001 chạm trần: mục cũ nhất (token 0) bị
        // loại. Phiên của nó phải bị hủy ngay, không được chỉ
        // mất liên kết rồi sống tiếp.
        const overflow = await resolveSsoAdoptSession({
          sessionId: null,
          ssoToken: tokenAt(10_000),
          client,
        });
        if (overflow.kind !== 'adopted') throw new Error('unreachable');
        minted.push(overflow.sessionId);
        expect(getSession(direct.id)).toBeNull();
        // Thu hồi token 0 sau đó cũng không hồi sinh được gì và
        // phiên mới nhất không bị ảnh hưởng.
        await expect(
          revokeSsoToken(tokenAt(0), fakeRedis(null)),
        ).resolves.toBe(true);
        expect(getSession(direct.id)).toBeNull();
        expect(getSession(overflow.sessionId)?.userId).toBe('user-r48-a');
      } finally {
        destroySession(direct.id);
        for (const id of minted) destroySession(id);
      }
    },
    60_000,
  );

  it('token được adopt-keep gắn lại tính là mới hoạt động, không bị loại trước token cũ hơn', async () => {
    // Bảng đang đầy sau test trên: token mới gắn vào sẽ loại
    // mục cũ nhất còn lại. Gắn token A, gắn token B, gắn lại A
    // (adopt-keep), rồi gắn thêm một token nữa — B phải là mục
    // bị loại theo trần chứ không phải A.
    const raw = redisOperator('user-r48-b', '000482');
    const client = fakeRedis(raw);
    const tokenA = tokenAt(20_001);
    const tokenB = tokenAt(20_002);
    const a = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: tokenA,
      client,
    });
    const b = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: tokenB,
      client,
    });
    if (a.kind !== 'adopted' || b.kind !== 'adopted') {
      throw new Error('unreachable');
    }
    const extraIds: string[] = [];
    try {
      const kept = await resolveSsoAdoptSession({
        sessionId: a.sessionId,
        ssoToken: tokenA,
        client,
      });
      expect(kept.kind).toBe('keep');
      // Gắn thêm đủ token mới để vòng loại theo trần quét qua
      // vị trí cũ của A và B: mỗi token mới loại một mục cũ
      // nhất, nên 9.999 token mới loại mọi mục có trước trừ
      // mục ở cuối bảng. A vừa gắn lại nên ở cuối và còn sống;
      // B không gắn lại nên bị hủy theo trần.
      for (let i = 0; i < 9_999; i++) {
        const result = await resolveSsoAdoptSession({
          sessionId: null,
          ssoToken: tokenAt(30_000 + i),
          client,
        });
        if (result.kind !== 'adopted') throw new Error('unreachable');
        extraIds.push(result.sessionId);
        if (i % 1_000 === 0) {
          expect(getSession(a.sessionId)?.userId).toBe('user-r48-b');
        }
      }
      expect(getSession(b.sessionId)).toBeNull();
      expect(getSession(a.sessionId)?.userId).toBe('user-r48-b');
      // Thu hồi A vẫn hủy được phiên của A vì liên kết còn nguyên.
      await expect(revokeSsoToken(tokenA, fakeRedis(null))).resolves.toBe(true);
      expect(getSession(a.sessionId)).toBeNull();
    } finally {
      destroySession(a.sessionId);
      destroySession(b.sessionId);
      for (const id of extraIds) destroySession(id);
    }
  }, 60_000);
});
