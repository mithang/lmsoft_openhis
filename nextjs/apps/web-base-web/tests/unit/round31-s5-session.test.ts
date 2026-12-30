import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as ssoAdoptGet } from '@/app/api/auth/sso-adopt/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import {
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, getSession } from '@/lib/session';

/**
 * Vòng 31 slice S5 web-base-web, nền V2.2 585ab8888 — residual
 * vòng 30: sso-adopt đối chiếu danh tính.
 *
 * Quy trình 6 bước: (1) Planning — chọn residual sso-adopt trong
 * ba residual vòng 30, đối chiếu mẫu web-base-hosp dot-2515
 * (UALogin AddCurrent: token SSO hợp lệ của người khác thì thay
 * danh tính, không giữ phiên cũ); senior tự duyệt flow, không
 * đổi UI/kiến trúc SSO. (2) Review — phạm vi chỉ route
 * sso-adopt + test này, fail-closed khi không chứng minh được
 * cùng một người, giữ phiên trực tiếp khi cookie SSO
 * thiếu/hết hạn/lỗi (không đá oan đăng nhập trực tiếp vì cookie
 * SSO cũ, như grace của hosp). (3) Development — test đỏ trước,
 * sửa tối thiểu. (4) Testing — targeted + hồi quy
 * session/sso/must-change + tsc/lint, upstream giả lập hoàn
 * toàn, không đăng nhập thật, không POST ghi thật. (5) Review —
 * đọc lại diff, tiếng Việt có dấu. (6) Publishing — chỉ commit
 * branch slice, không merge/push (parent tích hợp).
 *
 * Lỗ hổng trước sửa: đã có phiên BFF thì sso-adopt 302 về đích
 * ngay, không validate cookie SSO — đổi người ở SSO trên máy
 * dùng chung (đăng xuất SSO, người khác đăng nhập) mà portal
 * vẫn giữ danh tính cũ theo trượt 30 phút/trần 12 giờ, thao tác
 * ghi mang danh tính người trước.
 */

const mockResolveFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, resolveMustChangePasswordFlag: mockResolveFlag };
});

const mockValidateSsoToken = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, validateSsoToken: mockValidateSsoToken };
});

const operatorA = {
  userId: 'user-r31-a',
  userCode: 'NV31A',
  userName: 'Người kiểm vòng 31 A',
  organizeId: 'org-r31',
  topOrganizeId: 'top-org-r31',
};
const operatorB = {
  userId: 'user-r31-b',
  userCode: 'NV31B',
  userName: 'Người kiểm vòng 31 B',
  organizeId: 'org-r31',
  topOrganizeId: 'top-org-r31',
};

function adoptReq(cookie: string) {
  return new NextRequest(
    'http://127.0.0.1:3538/api/auth/sso-adopt?next=%2Fco-so',
    { headers: { cookie } },
  );
}

function sessionIdOf(res: Response): string | null {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(setCookie);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

beforeEach(() => {
  mockResolveFlag.mockReset();
  mockResolveFlag.mockResolvedValue(undefined);
  mockValidateSsoToken.mockReset();
});

describe('vòng 31 S5 — sso-adopt đối chiếu danh tính', () => {
  it('SSO là người khác: hủy phiên cũ, mint phiên mới đúng người SSO, no-store', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockResolvedValue(operatorB);
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-b`),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/co-so');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(getSession(newId)?.userCode).toBe('NV31B');
  });

  it('cùng userId (userCode lệch): giữ nguyên phiên cũ, không mint mới', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockResolvedValue({
      ...operatorA,
      userCode: 'NV31A-KHAC',
    });
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-a`),
    );
    expect(res.headers.get('location')).toBe('/co-so');
    expect(sessionIdOf(res)).toBeNull();
    expect(getSession(oldId)?.userCode).toBe('NV31A');
  });

  it('cùng userCode nhưng khác userId: coi là người khác, thay phiên', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockResolvedValue({
      ...operatorB,
      userCode: operatorA.userCode,
    });
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-b2`),
    );
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(oldId);
    expect(getSession(oldId)).toBeNull();
    expect(getSession(newId)?.userId).toBe('user-r31-b');
  });

  it('không chứng minh được cùng người (một bên chỉ userCode, một bên chỉ userId): fail-closed thay phiên', async () => {
    const { id: oldId } = createSession({
      userCode: 'NV31A',
      organizeId: 'org-r31',
      topOrganizeId: 'top-org-r31',
    });
    mockValidateSsoToken.mockResolvedValue({
      userId: 'user-r31-b',
      organizeId: 'org-r31',
      topOrganizeId: 'top-org-r31',
    });
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-b3`),
    );
    const newId = sessionIdOf(res);
    expect(newId).toBeTruthy();
    expect(getSession(oldId)).toBeNull();
    expect(getSession(newId)?.userId).toBe('user-r31-b');
  });

  it('phiên cũ hạn chế đổi mật khẩu + SSO người khác không cờ: cờ cũ không lây sang phiên mới', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operatorA, true),
    );
    mockValidateSsoToken.mockResolvedValue(operatorB);
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-b4`),
    );
    expect(res.headers.get('location')).toBe('/co-so');
    const newId = sessionIdOf(res);
    expect(operatorMustChangePassword(getSession(newId))).toBe(false);
  });

  it('SSO người khác có cờ đổi mật khẩu: phiên mới đi thẳng trang đổi mật khẩu', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockResolvedValue(
      withMustChangePassword(operatorB, true),
    );
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-b5`),
    );
    expect(res.headers.get('location')).toBe('/doi-mat-khau');
    const newId = sessionIdOf(res);
    expect(operatorMustChangePassword(getSession(newId))).toBe(true);
    expect(getSession(oldId)).toBeNull();
  });

  it('cookie SSO hết hạn/bị đá (validate null): giữ phiên BFF trực tiếp, không đá oan', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-chet`),
    );
    expect(res.headers.get('location')).toBe('/co-so');
    expect(sessionIdOf(res)).toBeNull();
    expect(getSession(oldId)?.userCode).toBe('NV31A');
  });

  it('validate SSO lỗi (Redis sập): giữ phiên BFF còn sống, không 500', async () => {
    const { id: oldId } = createSession(operatorA);
    mockValidateSsoToken.mockRejectedValue(new Error('Redis không phản hồi'));
    const res = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-loi`),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/co-so');
    expect(getSession(oldId)?.userCode).toBe('NV31A');
  });

  it('thiếu cookie SSO hoặc token toàn khoảng trắng: không validate, giữ phiên cũ (kể cả hạn chế)', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operatorA, true),
    );
    const res = await ssoAdoptGet(adoptReq(`${SESSION_COOKIE}=${oldId}`));
    expect(res.headers.get('location')).toBe('/doi-mat-khau');
    const res2 = await ssoAdoptGet(
      adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=%20%20`),
    );
    expect(res2.headers.get('location')).toBe('/doi-mat-khau');
    expect(mockValidateSsoToken).not.toHaveBeenCalled();
    expect(getSession(oldId)?.userCode).toBe('NV31A');
  });

  it('chưa có phiên BFF + SSO hợp lệ: mint như cũ (hồi quy)', async () => {
    mockValidateSsoToken.mockResolvedValue(operatorB);
    const res = await ssoAdoptGet(adoptReq(`${SSO_COOKIE}=tok-b6`));
    expect(res.headers.get('location')).toBe('/co-so');
    const newId = sessionIdOf(res);
    expect(getSession(newId)?.userCode).toBe('NV31B');
  });
});
