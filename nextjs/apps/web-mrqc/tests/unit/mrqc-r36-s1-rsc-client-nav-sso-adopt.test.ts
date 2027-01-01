import { describe, expect, it } from 'vitest';
import { loginOrSsoAdoptTarget } from '@/lib/require-operator';

/**
 * Vòng 36 S1 (residual vòng 34/35): cookie BFF còn đó nhưng record
 * phía máy chủ đã chết, cookie SSO còn sống. Vòng 34/35 chỉ nhận
 * lại phiên SSO cho điều hướng tài liệu (Sec-Fetch-Dest
 * document/iframe, mode navigate) và giữ deep link. Nhưng điều
 * hướng phía client của Next (bấm Link trong Shell khi phiên vừa
 * chết lúc trang đang mở) là fetch RSC: Sec-Fetch-Dest empty,
 * Sec-Fetch-Mode cors kèm header `RSC: 1` — bị xếp chung với
 * prefetch/subresource nên đá thẳng về /login, mất deep link, dù
 * cùng tình huống vắng hẳn cookie BFF thì middleware đã rewrite
 * chính request RSC đó sang sso-adopt và mint phiên mới. Prefetch
 * của Link cũng là request RSC tới trang đích (thêm
 * Next-Router-Prefetch) và nhánh vắng cookie cũng đã adopt/mint
 * trên nó từ trước, nên nhánh cookie chết phải nhất quán.
 *
 * Nay request RSC thật (header RSC đúng giá trị 1, dest empty,
 * mode cors/same-origin) cũng chuyển sang sso-adopt giữ deep
 * link: fetch của router tự đi theo 302 của adopt (cookie mới
 * được lưu và gửi ở hop đích) rồi nhận payload RSC của đúng
 * trang đích. Fetch thường không có header RSC, RSC sai giá trị,
 * subresource (dest image/mode no-cors) và thiếu cookie vẫn về
 * /login như cũ — không mint phiên trên response phụ thật.
 */

const DEEP_LINK = '/ho-so/xem-truoc?zyh=1';
const ADOPT_DEEP_LINK = '/api/auth/sso-adopt?next=%2Fho-so%2Fxem-truoc%3Fzyh%3D1';

function target(init: Record<string, string>, overrides = {}): string {
  return loginOrSsoAdoptTarget({
    hasSessionCookie: true,
    hasSsoCookie: true,
    requestHeaders: new Headers(init),
    currentPath: DEEP_LINK,
    ...overrides,
  });
}

const RSC_NAVIGATE = {
  rsc: '1',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-origin',
};

describe('mrqc vòng 36 S1 — điều hướng client RSC khi cookie BFF chết thì nhận lại phiên SSO', () => {
  it('bấm Link phía client (fetch RSC) -> sso-adopt giữ deep link, không về /login', () => {
    expect(target(RSC_NAVIGATE)).toBe(ADOPT_DEEP_LINK);
  });

  it('prefetch của Link (RSC + Next-Router-Prefetch) nhất quán với nhánh vắng cookie -> sso-adopt', () => {
    expect(
      target({ ...RSC_NAVIGATE, 'next-router-prefetch': '1', purpose: 'prefetch' }),
    ).toBe(ADOPT_DEEP_LINK);
  });

  it('RSC với mode same-origin và giá trị header kẹp khoảng trắng vẫn nhận lại phiên', () => {
    expect(
      target({ rsc: ' 1 ', 'sec-fetch-dest': ' Empty ', 'sec-fetch-mode': 'SAME-ORIGIN' }),
    ).toBe(ADOPT_DEEP_LINK);
  });

  it('fetch thường không có header RSC vẫn về /login như vòng 34', () => {
    expect(
      target({ 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors' }),
    ).toBe('/login');
  });

  it('header RSC sai giá trị không được coi là điều hướng client', () => {
    for (const rsc of ['0', 'true', '', '11']) {
      expect(
        target({ ...RSC_NAVIGATE, rsc }),
        JSON.stringify(rsc),
      ).toBe('/login');
    }
  });

  it('subresource giả danh RSC (dest/mode không phải fetch trang) vẫn về /login', () => {
    for (const init of [
      { rsc: '1', 'sec-fetch-dest': 'image', 'sec-fetch-mode': 'no-cors' },
      { rsc: '1', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'no-cors' },
      { rsc: '1', 'sec-fetch-dest': 'style', 'sec-fetch-mode': 'cors' },
    ]) {
      expect(target(init), JSON.stringify(init)).toBe('/login');
    }
  });

  it('RSC nhưng thiếu cookie SSO hoặc thiếu cookie BFF -> /login như cũ', () => {
    expect(target(RSC_NAVIGATE, { hasSsoCookie: false })).toBe('/login');
    expect(target(RSC_NAVIGATE, { hasSessionCookie: false })).toBe('/login');
  });

  it('RSC với deep link bẩn -> adopt fail-closed về trang chủ, không rời cổng', () => {
    expect(target(RSC_NAVIGATE, { currentPath: '//host-la.example/ho-so' })).toBe(
      '/api/auth/sso-adopt?next=%2F',
    );
  });
});
