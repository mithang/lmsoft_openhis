import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  sessionCookieHeader,
} from '@/lib/session';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 24 S1 (session/auth/token): nhận diện production chỉ
 * trim + lowercase nên NODE_ENV dính ký tự vô hình/fullwidth/
 * đồng dạng khi sao chép cấu hình ('pro<ZWSP>duction',
 * BOM + 'production', fullwidth, Cyrillic lookalike) không
 * được coi là production — cả ba chốt fail-closed cùng tắt:
 * thiếu BFF_SESSION_SECRET vẫn mint phiên trần, cookie trần
 * trình kèm vẫn được nhận và Set-Cookie mất Secure, dù người
 * vận hành tin đang chạy production. Header session.ts đã ghi
 * đây là residual ("gấp đồng dạng Unicode sâu hơn như
 * web-base-web là residual").
 *
 * Nay gấp sâu trước khi so: NFKC, bỏ ký tự điều khiển/định
 * dạng/kết hợp vô hình ở mọi vị trí, gấp lookalike
 * Cyrillic/Greek của các chữ trong 'production', rồi so khớp
 * tuyệt đối — giá trị khác thật ('development', 'prod',
 * 'production-x') vẫn không phải production.
 */
const OPERATOR = {
  userId: 'user-r24',
  userCode: 'acc-r24',
  userName: 'Người dùng vòng 24',
  topOrganizeId: 'org-r24',
  organizeId: 'org-r24',
  roleIdList: [],
  isRoot: false,
} as unknown as OperatorModel;

const STRONG_SECRET = 'khoa-bi-mat-vong-24-du-dai-tren-32-ky-tu';

// Mọi biến thể dưới đây đều đọc là "production" với người vận
// hành nhưng trim+lowercase cũ đều trượt.
const PRODUCTION_VARIANTS: Array<[string, string]> = [
  ['ZWSP giữa chuỗi', 'pro\u200Bduction'],
  ['BOM đầu chuỗi', '\uFEFFproduction'],
  ['ZWSP cuối chuỗi', 'production\u200B'],
  ['soft hyphen giữa chuỗi', 'produc\u00ADtion'],
  ['fullwidth', '\uFF50\uFF52\uFF4F\uFF44\uFF55\uFF43\uFF54\uFF49\uFF4F\uFF4E'],
  ['Cyrillic lookalike chữ o', 'pr\u043Edu\u0441tion'],
  ['Greek lookalike chữ o', 'pr\u03BFduction'],
  ['khoảng trắng + hoa (đã đúng từ trước)', ' Production '],
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('mrqc-r24-s1 gấp đồng dạng NODE_ENV production', () => {
  it.each(PRODUCTION_VARIANTS)(
    '%s: thiếu secret mạnh thì fail-closed, cookie có Secure',
    (_label, nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      expect(productionSessionSecretError()).toMatch(/BFF_SESSION_SECRET/);
      expect(() => createSession(OPERATOR)).toThrow(/BFF_SESSION_SECRET/);
      expect(clearSessionCookieHeader()).toContain('; Secure');
    },
  );

  it.each(PRODUCTION_VARIANTS)(
    '%s: cookie trần mint từ dev không được nhận lại',
    (_label, nodeEnv) => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('BFF_SESSION_SECRET', '');
      const { id } = createSession(OPERATOR);
      try {
        vi.stubEnv('NODE_ENV', nodeEnv);
        expect(getSession(id)).toBeNull();
      } finally {
        destroySession(id);
      }
    },
  );

  it('biến thể production + secret mạnh: mint được, cookie ký + Secure', () => {
    vi.stubEnv('NODE_ENV', 'pro\u200Bduction');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_SECRET);
    expect(productionSessionSecretError()).toBeNull();
    const { id, expiresAt } = createSession(OPERATOR);
    try {
      const header = sessionCookieHeader(id, expiresAt);
      expect(header).toContain('; Secure');
      expect(header).toContain(`${id}.`);
      // Signed-only: id trần bị từ chối, giá trị đã ký trong
      // header mới là cookie trình duyệt trình lại.
      expect(getSession(id)).toBeNull();
      const presented = header.split(';')[0].split('=').slice(1).join('=');
      expect(getSession(presented)?.userCode).toBe('acc-r24');
    } finally {
      destroySession(id);
    }
  });

  it.each(['development', 'prod', 'production-x', 'pro\u200Bduction-x', 'test', ''])(
    'giá trị %j không phải production: dev trần giữ nguyên',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      expect(productionSessionSecretError()).toBeNull();
      const { id } = createSession(OPERATOR);
      try {
        expect(getSession(id)?.userCode).toBe('acc-r24');
        expect(clearSessionCookieHeader()).not.toContain('; Secure');
      } finally {
        destroySession(id);
      }
    },
  );
});
