import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  clearMustChangeSession,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 50 S1 (phần nối dây sản xuất): clearMustChangeSession phải
 * truyền danh tính của người vừa đổi mật khẩu xuống
 * clearSsoMustChangePassword để lib/sso-adopt đối chiếu bản Redis
 * trước khi xóa cờ — cookie SSO trình kèm có thể thuộc người khác
 * trên máy dùng chung. Hành vi đối chiếu/không ghi CAS khi lệch
 * người khóa ở round50-s1-session.test.ts; ở đây khóa caller sản
 * xuất thật sự truyền danh tính, đồng thời xoay id phiên như vòng
 * 32 S5 giữ nguyên. Redis giả lập hoàn toàn qua mock module.
 */

const mockClearSsoFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, clearSsoMustChangePassword: mockClearSsoFlag };
});

const operator = {
  userId: 'user-r50-s1',
  userCode: 'NV50S1',
  userName: 'Người kiểm vòng 50 S1',
  topOrganizeId: 'org-r50-s1',
};

beforeEach(() => {
  mockClearSsoFlag.mockReset();
  mockClearSsoFlag.mockResolvedValue(true);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 50 S1 — clearMustChangeSession truyền danh tính kỳ vọng', () => {
  it('cookie SSO trình kèm: gọi xóa cờ kèm đúng userId/userCode của phiên, id cũ chết', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operator, true),
    );
    const cookies: Record<string, string> = {
      [SESSION_COOKIE]: oldId,
      [SSO_COOKIE]: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    };
    const rotated = await clearMustChangeSession(
      {
        cookies: {
          get: (name: string) =>
            cookies[name] ? { value: cookies[name] } : undefined,
        },
      },
      withMustChangePassword(operator, true),
    );
    expect(rotated).not.toBeNull();
    expect(rotated?.id).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    const renewed = getSession(rotated?.id);
    expect(renewed?.userCode).toBe(operator.userCode);
    expect(operatorMustChangePassword(renewed)).toBe(false);
    expect(mockClearSsoFlag).toHaveBeenCalledTimes(1);
    expect(mockClearSsoFlag).toHaveBeenCalledWith(
      '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      undefined,
      { userId: operator.userId, userCode: operator.userCode },
    );
    destroySession(rotated?.id);
  });

  it('không cookie SSO: không gọi xóa cờ Redis, phiên vẫn xoay như cũ', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operator, true),
    );
    const rotated = await clearMustChangeSession(
      {
        cookies: {
          get: (name: string) =>
            name === SESSION_COOKIE ? { value: oldId } : undefined,
        },
      },
      withMustChangePassword(operator, true),
    );
    expect(rotated).not.toBeNull();
    expect(mockClearSsoFlag).not.toHaveBeenCalled();
    destroySession(rotated?.id);
  });
});
