import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loginOrSsoAdoptTarget } from '@/lib/require-operator';

/**
 * Vòng 34 S1: cookie phiên BFF còn đó nhưng record phía máy chủ
 * đã chết (hết trượt 30 phút, chạm trần tuyệt đối 12 giờ, hoặc
 * tiến trình BFF khởi động lại làm mất store trong bộ nhớ) thì
 * middleware chỉ thấy cookie nên cho qua, rồi requireOperator đá
 * thẳng về /login — dù cookie SSO .NET còn sống và cùng tình
 * huống khi cookie BFF vắng mặt middleware đã tự nhận phiên SSO
 * qua sso-adopt. Người dùng đang đăng nhập chung bị bắt đăng
 * nhập lại ở cổng này chỉ vì cookie chết còn nằm trong trình
 * duyệt (Max-Age chưa hết). Mẫu web-base-web vòng 46 S1 /
 * web-base-hosp dot-2416 đã đóng, web-mrqc còn sót.
 *
 * Nay điều hướng trang thật + còn cả hai cookie thì chuyển sang
 * sso-adopt để validate phiên SSO ở Redis và mint cookie mới;
 * SSO cũng chết thì adopt về /login?next=... (không vòng lặp).
 * Prefetch/subresource, thiếu cookie SSO hoặc thiếu cookie BFF
 * (middleware đã lo nhánh vắng cookie) giữ nguyên về /login —
 * không mint phiên trên response phụ. Đích sau adopt là trang
 * chủ: middleware cổng này chưa ghi đường trang hiện tại vào
 * header (ngoài phạm vi lib vòng này) nên chưa giữ được deep
 * link, vẫn hơn đá về form đăng nhập khi SSO còn sống.
 */

function headersOf(init: Record<string, string>): Pick<Headers, 'get'> {
  return new Headers(init);
}

const NAVIGATE = { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate' };

describe('mrqc vòng 34 S1 — cookie BFF chết, SSO còn sống thì nhận lại phiên', () => {
  it('điều hướng trang thật + còn cookie BFF chết + cookie SSO -> sso-adopt', () => {
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: true,
        hasSsoCookie: true,
        requestHeaders: headersOf(NAVIGATE),
      }),
    ).toBe('/api/auth/sso-adopt?next=%2F');
  });

  it('iframe và giá trị Sec-Fetch hoa/kẹp khoảng trắng vẫn là điều hướng thật', () => {
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: true,
        hasSsoCookie: true,
        requestHeaders: headersOf({
          'sec-fetch-dest': ' Iframe ',
          'sec-fetch-mode': 'NAVIGATE',
        }),
      }),
    ).toBe('/api/auth/sso-adopt?next=%2F');
  });

  it('thiếu hẳn Sec-Fetch (trình duyệt cũ/điều hướng trực tiếp) -> sso-adopt', () => {
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: true,
        hasSsoCookie: true,
        requestHeaders: headersOf({}),
      }),
    ).toBe('/api/auth/sso-adopt?next=%2F');
  });

  it('prefetch/subresource không mint phiên trên response phụ -> /login', () => {
    for (const init of [
      { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors' },
      { 'sec-fetch-dest': 'image', 'sec-fetch-mode': 'no-cors' },
      { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'cors' },
    ]) {
      expect(
        loginOrSsoAdoptTarget({
          hasSessionCookie: true,
          hasSsoCookie: true,
          requestHeaders: headersOf(init),
        }),
        JSON.stringify(init),
      ).toBe('/login');
    }
  });

  it('thiếu cookie SSO hoặc thiếu cookie BFF -> /login như cũ', () => {
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: true,
        hasSsoCookie: false,
        requestHeaders: headersOf(NAVIGATE),
      }),
    ).toBe('/login');
    expect(
      loginOrSsoAdoptTarget({
        hasSessionCookie: false,
        hasSsoCookie: true,
        requestHeaders: headersOf(NAVIGATE),
      }),
    ).toBe('/login');
  });

  it('requireOperator nối chốt này với cookie SSO thật + header request', () => {
    const src = readFileSync(
      new URL('../../src/lib/require-operator.ts', import.meta.url),
      'utf8',
    );
    expect(src).toContain('loginOrSsoAdoptTarget({');
    expect(src).toContain('SSO_COOKIE');
    expect(src).toContain('await headers()');
    // Cookie SSO toàn khoảng trắng tính như thiếu (không adopt oan).
    expect(src).toContain('?.value?.trim()');
  });
});
