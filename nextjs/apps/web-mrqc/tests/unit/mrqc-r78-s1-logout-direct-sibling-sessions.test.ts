import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPOST } from '@/app/api/auth/logout/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  createSession,
  getSession,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 78 S1 (residual vòng 49/50): đăng xuất quét phiên anh
 * em cùng người trong cổng này mới đi qua danh tính đọc từ
 * token SSO (revokeSsoToken) — đăng nhập trực tiếp không có
 * cookie SSO, hoặc cookie SSO đã mất/không chứng minh được
 * danh tính, thì logout chỉ hủy đúng phiên trình kèm và phiên
 * trực tiếp anh em của cùng người (trình duyệt/hồ sơ khác trên
 * máy trạm dùng chung) sống tiếp theo trượt tới trần tuyệt đối
 * 12 giờ sau khi người dùng đã đăng xuất. Cùng một thao tác
 * đăng xuất cho hai kết quả khác nhau chỉ vì có/không cookie
 * SSO. Phiên trình kèm còn sống tự nó đã chứng minh danh tính
 * (getSession kiểm chữ ký/hạn như mọi guard) nên nay logout
 * quét mọi phiên của đúng người đó bằng cùng luật cùng-người
 * vòng 32/49 (destroySessionsByOperatorIdentity) trước khi
 * thu hồi token SSO. Fail-closed: cookie phiên chết/rác, hay
 * id trần khi signed-only (biết id trần chỉ hủy được đúng
 * phiên đó như vòng 1), không chứng minh được danh tính thì
 * không quét phiên nào khác; request sai dạng 400/415 giữ
 * nguyên mọi phiên như chốt cũ. Người khác (khác userId, kể
 * cả trùng userCode) không bị chạm. Không login thật, không
 * cookie SSO nên không chạm Redis.
 */

// Fixture ghép mảnh tại chỗ, không phải secret thật.
const STRONG_FIXTURE = ['r78', 'Kx9', 'mQ2', 'vL7', 'pR4', 'wZ8', 'nT5', 'jH3', 'bY6', 'cF1'].join('-');

function logoutReq(
  cookieValue: string | null,
  init: { query?: string; contentType?: string } = {},
): NextRequest {
  return new NextRequest(
    `http://127.0.0.1:3020/api/auth/logout${init.query ?? ''}`,
    {
      method: 'POST',
      headers: {
        'content-type': init.contentType ?? 'application/json',
        ...(cookieValue
          ? { cookie: `${SESSION_COOKIE}=${cookieValue}` }
          : {}),
      },
    },
  );
}

describe('mrqc r78 s1 — đăng xuất trực tiếp quét phiên anh em cùng người', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('không cookie SSO: hủy phiên trình kèm + mọi phiên cùng người, người khác giữ nguyên', async () => {
    const presented = createSession({
      userId: 'user-r78-a',
      userCode: '000781',
    });
    const siblingSameId = createSession({
      userId: 'USER-R78-A',
      userCode: '000782',
    });
    const siblingCodeOnly = createSession({ userCode: '000781' });
    const otherUserSameCode = createSession({
      userId: 'user-r78-b',
      userCode: '000781',
    });

    const res = await logoutPOST(logoutReq(presented.id));

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(getSession(presented.id)).toBeNull();
    expect(getSession(siblingSameId.id)).toBeNull();
    expect(getSession(siblingCodeOnly.id)).toBeNull();
    expect(getSession(otherUserSameCode.id)?.userId).toBe('user-r78-b');
  });

  it('request sai dạng 400/415: không quét phiên nào', async () => {
    const presented = createSession({
      userId: 'user-r78-c',
      userCode: '000783',
    });
    const sibling = createSession({
      userId: 'user-r78-c',
      userCode: '000783',
    });

    const badQuery = await logoutPOST(
      logoutReq(presented.id, { query: '?dryRun=1' }),
    );
    expect(badQuery.status).toBe(400);
    const badType = await logoutPOST(
      logoutReq(presented.id, { contentType: 'text/plain' }),
    );
    expect(badType.status).toBe(415);
    expect(getSession(presented.id)?.userCode).toBe('000783');
    expect(getSession(sibling.id)?.userCode).toBe('000783');
  });

  it('cookie phiên rác/thiếu: không chứng minh được danh tính thì không quét', async () => {
    const sibling = createSession({
      userId: 'user-r78-d',
      userCode: '000784',
    });

    const garbage = await logoutPOST(logoutReq('khong-phai-phien-r78'));
    expect(garbage.status).toBe(200);
    const missing = await logoutPOST(logoutReq(null));
    expect(missing.status).toBe(200);
    expect(getSession(sibling.id)?.userCode).toBe('000784');
  });

  it('signed-only: id trần chỉ hủy đúng phiên đó, cookie ký thật mới quét anh em', async () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_FIXTURE);
    const presented = createSession({
      userId: 'user-r78-e',
      userCode: '000785',
    });
    const sibling = createSession({
      userId: 'user-r78-e',
      userCode: '000785',
    });

    const bare = await logoutPOST(logoutReq(presented.id));
    expect(bare.status).toBe(200);
    expect(getSession(sessionCookieValue(presented.id))).toBeNull();
    expect(getSession(sessionCookieValue(sibling.id))?.userCode).toBe(
      '000785',
    );

    const presented2 = createSession({
      userId: 'user-r78-e',
      userCode: '000785',
    });
    const signed = await logoutPOST(
      logoutReq(sessionCookieValue(presented2.id)),
    );
    expect(signed.status).toBe(200);
    expect(getSession(sessionCookieValue(presented2.id))).toBeNull();
    expect(getSession(sessionCookieValue(sibling.id))).toBeNull();
  });
});
