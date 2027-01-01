import { describe, expect, it, vi } from 'vitest';
import {
  resolveSsoAdoptSession,
  sameSsoIdentity,
} from '@/lib/sso-adopt';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 32 S1 (gợi ý vòng 31, mẫu web-base-web vòng 31 S5 /
 * web-base-hosp dot-2515): route sso-adopt hiện tại thấy phiên
 * BFF còn sống là 302 về đích ngay, KHÔNG đối chiếu cookie SSO
 * hiện tại — đổi người ở SSO trên máy dùng chung (đăng xuất/
 * đăng nhập tài khoản khác ở cổng SSO) mà cookie BFF cũ còn
 * sống thì portal giữ danh tính cũ theo trượt tới trần 12 giờ.
 * Phạm vi vòng này chỉ lib: chốt quyết định adopt nằm ở
 * resolveSsoAdoptSession (sso-adopt.ts) để route nối vào thay
 * nhánh tắt hiện tại; test này chứng minh quyết định đúng ở
 * tầng lib với fake Redis, không login thật, không ghi DB.
 */

const TOKEN_A = '11111111-2222-4333-8444-555555555555';
const TOKEN_B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

function redisOperator(partial: Record<string, unknown> = {}): string {
  return JSON.stringify({
    UserId: 'user-a',
    UserCode: '000001',
    UserName: 'Người A',
    OrganizeId: 'org-1',
    TopOrganizeId: 'org-1',
    AppId: 'MRQC',
    RoleIdList: ['role-1'],
    ...partial,
  });
}

function fakeRedis(raw: string | null) {
  return {
    get: vi.fn().mockResolvedValue(raw),
    expire: vi.fn().mockResolvedValue(1),
  };
}

describe('vòng 32 S1 — sameSsoIdentity (cùng một người?)', () => {
  it('userId quyết định khi cả hai phía có: khác userId là người khác dù trùng userCode', () => {
    expect(
      sameSsoIdentity(
        { userId: 'user-a', userCode: '000001' },
        { userId: 'user-b', userCode: '000001' },
      ),
    ).toBe(false);
    expect(
      sameSsoIdentity(
        { userId: 'user-a', userCode: '000001' },
        { userId: 'user-a', userCode: '000002' },
      ),
    ).toBe(true);
  });

  it('thiếu userId một phía mới đối chiếu userCode; trim + không phân biệt hoa-thường', () => {
    expect(
      sameSsoIdentity(
        { userId: null, userCode: ' 000001 ' },
        { userId: 'user-a', userCode: '000001' },
      ),
    ).toBe(true);
    expect(
      sameSsoIdentity({ userId: ' USER-A ' }, { userId: 'user-a' }),
    ).toBe(true);
  });

  it('không đủ cặp trường để chứng minh cùng người -> false (fail-closed thay phiên)', () => {
    expect(sameSsoIdentity({ userId: 'user-a' }, { userCode: '000001' })).toBe(false);
    expect(sameSsoIdentity({}, {})).toBe(false);
    expect(
      sameSsoIdentity({ userId: '   ' }, { userId: '\u200b' }),
    ).toBe(false);
  });

  it('mã bẩn ký tự vô hình giữa chuỗi không khớp mã sạch lookalike', () => {
    expect(
      sameSsoIdentity({ userId: 'user\u200b-a' }, { userId: 'user-a' }),
    ).toBe(false);
    expect(
      sameSsoIdentity(
        { userId: null, userCode: '000\u200b001' },
        { userId: null, userCode: '000001' },
      ),
    ).toBe(false);
  });
});

describe('vòng 32 S1 — resolveSsoAdoptSession đối chiếu danh tính SSO hiện tại', () => {
  it('SSO đã đổi người: hủy phiên BFF cũ, mint phiên mới đúng người SSO', async () => {
    const old = createSession({
      userId: 'user-a',
      userCode: '000001',
      userName: 'Người A',
      organizeId: 'org-1',
      topOrganizeId: 'org-1',
    });
    try {
      const result = await resolveSsoAdoptSession({
        sessionId: old.id,
        ssoToken: TOKEN_B,
        client: fakeRedis(
          redisOperator({
            UserId: 'user-b',
            UserCode: '000002',
            UserName: 'Người B',
          }),
        ),
      });
      expect(result.kind).toBe('adopted');
      if (result.kind !== 'adopted') throw new Error('unreachable');
      expect(result.operator.userId).toBe('user-b');
      expect(result.sessionId).not.toBe(old.id);
      // Phiên cũ chết hẳn, không sống song song với danh tính mới.
      expect(getSession(old.id)).toBeNull();
      expect(getSession(result.sessionId)?.userId).toBe('user-b');
      destroySession(result.sessionId);
    } finally {
      destroySession(old.id);
    }
  });

  it('cùng một người: giữ nguyên phiên cũ (kể cả cơ sở đã chuyển), không mint mới', async () => {
    const old = createSession({
      userId: 'user-a',
      userCode: '000001',
      userName: 'Người A',
      organizeId: 'org-da-chuyen',
      topOrganizeId: 'org-1',
    });
    try {
      const result = await resolveSsoAdoptSession({
        sessionId: old.id,
        ssoToken: TOKEN_A,
        client: fakeRedis(redisOperator()),
      });
      expect(result.kind).toBe('keep');
      if (result.kind !== 'keep') throw new Error('unreachable');
      expect(result.operator.organizeId).toBe('org-da-chuyen');
      expect(getSession(old.id)?.userId).toBe('user-a');
    } finally {
      destroySession(old.id);
    }
  });

  it('không chứng minh được cùng người (phiên cũ chỉ userId, SSO chỉ userCode): thay phiên theo SSO', async () => {
    const old = createSession({ userId: 'user-a' });
    try {
      const result = await resolveSsoAdoptSession({
        sessionId: old.id,
        ssoToken: TOKEN_A,
        client: fakeRedis(redisOperator({ UserId: null })),
      });
      expect(result.kind).toBe('adopted');
      expect(getSession(old.id)).toBeNull();
      if (result.kind === 'adopted') destroySession(result.sessionId);
    } finally {
      destroySession(old.id);
    }
  });

  it('SSO hết hạn/bị đá/lỗi: giữ phiên BFF trực tiếp còn sống, không đá oan', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    try {
      for (const raw of [null, 'SIDELINED']) {
        const result = await resolveSsoAdoptSession({
          sessionId: old.id,
          ssoToken: TOKEN_A,
          client: fakeRedis(raw),
        });
        expect(result.kind).toBe('keep');
      }
      const redisDown = await resolveSsoAdoptSession({
        sessionId: old.id,
        ssoToken: TOKEN_A,
        client: {
          get: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')),
          expire: vi.fn(),
        },
      });
      expect(redisDown.kind).toBe('keep');
      expect(getSession(old.id)?.userId).toBe('user-a');
    } finally {
      destroySession(old.id);
    }
  });

  it('không cookie SSO: có phiên BFF thì keep, không phiên thì login, không chạm Redis', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    const client = fakeRedis(redisOperator());
    try {
      expect(
        (await resolveSsoAdoptSession({ sessionId: old.id, ssoToken: null, client })).kind,
      ).toBe('keep');
      expect(
        (await resolveSsoAdoptSession({ sessionId: null, ssoToken: '   ', client })).kind,
      ).toBe('login');
      expect(client.get).not.toHaveBeenCalled();
    } finally {
      destroySession(old.id);
    }
  });

  it('chưa có phiên BFF + SSO hợp lệ: mint phiên mới như adopt cũ; SSO chết: login', async () => {
    const adopted = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: TOKEN_A,
      client: fakeRedis(redisOperator()),
    });
    expect(adopted.kind).toBe('adopted');
    if (adopted.kind === 'adopted') {
      expect(getSession(adopted.sessionId)?.userCode).toBe('000001');
      destroySession(adopted.sessionId);
    }
    const dead = await resolveSsoAdoptSession({
      sessionId: null,
      ssoToken: TOKEN_A,
      client: fakeRedis('SIDELINED'),
    });
    expect(dead.kind).toBe('login');
  });

  it('phiên cũ bị hủy song song trong lúc validate mà SSO cùng người: mint lại từ token đã trình, không keep cookie chết', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    const raw = redisOperator();
    const client = {
      get: vi.fn().mockImplementation(async () => {
        destroySession(old.id);
        return raw;
      }),
      expire: vi.fn().mockResolvedValue(1),
    };
    const result = await resolveSsoAdoptSession({
      sessionId: old.id,
      ssoToken: TOKEN_A,
      client,
    });
    expect(result.kind).toBe('adopted');
    if (result.kind === 'adopted') {
      expect(result.sessionId).not.toBe(old.id);
      destroySession(result.sessionId);
    }
  });
});
