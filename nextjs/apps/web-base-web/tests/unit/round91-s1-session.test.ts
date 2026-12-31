import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  sessionCookieHeader,
  sessionCookieSecureAttr,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 91 S1 web-base-web, nền f18e9876e — residual vòng 43
 * S5 + vòng 90 S1: cookie phiên chỉ Secure ngoài vận hành
 * thật khi NEXT_PUBLIC_APP_URL khớp đúng biểu thức
 * /^https:\/\//i sau trim, trong khi vòng 90 đã gấp mọi
 * biến thể giả dạng của NODE_ENV (đồng dạng Cyrillic/Hy
 * Lạp/chữ nhỏ-caps, dấu tổ hợp, leet, ký tự vô hình, toàn
 * chiều, dấu phân cách) về mẫu 'production'. Cùng một lỗi
 * cấu hình (người vận hành copy địa chỉ công khai từ tài
 * liệu, gõ nhầm layout bàn phím, custom server đặt lệch)
 * trên scheme https vì thế vẫn fail-open: triển khai https
 * thật với NODE_ENV staging/custom server cấp và xóa
 * cookie phiên không Secure, trình duyệt được phép gửi id
 * phiên qua http thường của cùng host — đúng mối đe dọa
 * vòng 43 đã đóng cho dạng https viết sạch. Nay scheme
 * được gấp bằng đúng helper chuẩn hóa vòng 89/90 rồi mới
 * so với 'https' kèm '://': biến thể gấp về đúng https là
 * https công khai (Secure cả cấp lẫn xóa), còn http thật
 * (kể cả biến thể gấp về http), httpsx/xhttps, dạng thiếu
 * một gạch chéo đã khóa ở vòng 43 ('https:host',
 * 'https:/host'), ftp và rỗng giữ nguyên không ép Secure
 * để không vỡ đăng nhập nội bộ 127.0.0.1. Vận hành thật
 * vẫn luôn Secure, []/0/false/null thật ở trường
 * passthrough giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/env.ts + src/lib/session.ts + test này,
 * không merge/push, không HO71) → Review (đối chiếu vòng
 * 43/89/90 S1) → Development (test đỏ trước, sửa tối thiểu
 * fail-closed) → Testing (targeted vitest + hồi quy
 * Secure/env vòng 43/90/89, tsc heap768 nếu RAM cho phép)
 * → Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */
const HOST = 'base-web.benh-vien.example';
const VARIANTS = [
  // Toàn chiều (NFKC): scheme, dấu hai chấm và gạch chéo.
  `ｈｔｔｐｓ：／／${HOST}`,
  `https：//${HOST}`,
  `https:/／${HOST}`,
  // Đồng dạng Cyrillic: р (U+0440) thay p, ѕ (U+0455) thay s.
  `htt\u0440\u0455://${HOST}`,
  // Đồng dạng Hy Lạp: ρ (U+03C1) thay p.
  `htt\u03c1s://${HOST}`,
  // Chữ nhỏ-caps nhìn như https.
  `\u029c\u1d1b\u1d1b\u1d18\ua731://${HOST}`,
  // Dấu sẵn và dấu tổ hợp trên chữ của scheme.
  `http\u015b://${HOST}`,
  `https\u0301://${HOST}`,
  // Leet: 7 thay t, 5/$ thay s.
  `h77p5://${HOST}`,
  `http$://${HOST}`,
  // Ký tự vô hình/định dạng chèn trong scheme và trước scheme.
  `ht\u200btps://${HOST}`,
  `\ufeffhttps://${HOST}`,
  `https\u00ad://${HOST}`,
  // Dấu phân cách như helper vòng 89/90, kết hợp khoảng
  // trắng bao và hoa-thường cũ.
  `ht-tps://${HOST}`,
  `ht tps://${HOST}`,
  `  HTTPS://${HOST}  `,
];
const NON_HTTPS = [
  `http://${HOST}`,
  // Biến thể gấp về http, không phải https.
  `h77p://${HOST}`,
  `htt\u0440://${HOST}`,
  `httpsx://${HOST}`,
  `xhttps://${HOST}`,
  // Dạng thiếu gạch chéo đã khóa ở vòng 43 S5.
  `https:${HOST}`,
  `https:/${HOST}`,
  `ftp://${HOST}`,
  'http://127.0.0.1:3538',
  '',
  '   ',
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 91 S1 — NEXT_PUBLIC_APP_URL giả dạng https vẫn Secure', () => {
  it('mọi biến thể gấp về https:// đều cấp và xóa cookie Secure ngoài vận hành thật', () => {
    vi.stubEnv('NODE_ENV', 'staging');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    for (const variant of VARIANTS) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', variant);
      expect(sessionCookieSecureAttr(), JSON.stringify(variant)).toBe(
        '; Secure',
      );
      expect(
        sessionCookieHeader(
          '00000000-0000-4000-8000-000000000091',
          Date.now() + 30 * 60_000,
        ),
        JSON.stringify(variant),
      ).toContain('; Secure');
      expect(clearSessionCookieHeader(), JSON.stringify(variant)).toContain(
        '; Secure',
      );
    }
  });

  it('http thật, scheme gần giống và dạng thiếu gạch chéo giữ nguyên không ép Secure', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    for (const value of NON_HTTPS) {
      vi.stubEnv('NEXT_PUBLIC_APP_URL', value);
      expect(sessionCookieSecureAttr(), JSON.stringify(value)).toBe('');
      expect(clearSessionCookieHeader(), JSON.stringify(value)).not.toContain(
        'Secure',
      );
    }
  });

  it('vận hành thật vẫn luôn Secure, []/0/false/null thật không đổi', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
    expect(sessionCookieSecureAttr()).toBe('; Secure');

    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
    const session = createSession({
      userId: 'u-91',
      userCode: 'NV91',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    expect(sessionCookieValue(session.id)).toBe(session.id);
    expect(getSession(session.id)).toMatchObject({
      userCode: 'NV91',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(session.id);
  });
});
