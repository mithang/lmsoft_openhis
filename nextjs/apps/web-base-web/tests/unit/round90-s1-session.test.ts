import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isKnownDevSessionSecret,
  isProductionEnv,
  productionIdentitySecretError,
  sessionSecret,
} from '@/lib/env';
import {
  createSession,
  destroySession,
  getSession,
  productionSessionSecretError,
  resolvePresentedSessionId,
  sessionCookieSecureAttr,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 90 S1 web-base-web, nền ff4eeebd0 — residual vòng 89:
 * helper secret đã gấp đồng dạng Cyrillic/Hy Lạp/chữ nhỏ-caps,
 * bỏ dấu tổ hợp, gấp leet mở rộng và ký tự vô hình, nhưng
 * isProductionEnv (lib/env.ts, dùng chung mọi chốt secret/
 * phiên từ vòng 59) vẫn chỉ cắt khoảng trắng + hạ hoa-thường
 * rồi so đúng từng ký tự với 'production'. NODE_ENV giả dạng
 * vận hành thật bằng một chữ đồng dạng/có dấu/leet/vô hình
 * (người vận hành gõ nhầm layout bàn phím, copy từ tài liệu,
 * custom server đặt lệch) vì thế bị coi là ngoài vận hành
 * thật: sessionSecret trả mặc định phát triển thay vì throw,
 * productionIdentitySecretError/productionSessionSecretError
 * trả null, phiên trần không ký được mint và nhận id trần,
 * cookie không Secure — fail-open đồng loạt dù ý định cấu
 * hình rõ ràng là vận hành thật. Nay isProductionEnv gấp giá
 * trị bằng đúng helper chuẩn hóa của chốt secret vòng 89 rồi
 * mới so với 'production': mọi biến thể gấp về đúng mẫu đều
 * là vận hành thật (fail-closed), còn 'production' thật và
 * giá trị phát triển/kiểm thử hợp lệ ('development', 'test',
 * 'staging', 'prod', 'productionx', rỗng) giữ nguyên, không
 * tự đoán bí danh. Secret thật đủ dài và []/0/false/null thật
 * ở trường passthrough giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/env.ts + test này, không merge/push, không
 * HO71) → Review (đối chiếu vòng 59/86/89 S1) → Development
 * (test đỏ trước, sửa tối thiểu fail-closed) → Testing
 * (targeted vitest + hồi quy secret/env vòng 89/86/59/57,
 * tsc heap768 nếu RAM cho phép) → Review (đọc lại diff,
 * tiếng Việt đầy đủ dấu) → Publishing (chỉ commit branch
 * slice, parent tích hợp).
 */
const STRONG = 'r90-secret-that-du-dai-32-ky-tu-tro-len-x';
const VARIANTS = [
  // Đồng dạng Cyrillic: р (U+0440), о (U+043E), с (U+0441),
  // т (U+0442), і (U+0456); hoa Р/О hạ xuống trước khi gấp.
  '\u0440r\u043edu\u0441\u0442\u0456\u043en',
  '\u0420R\u041eDUCTION',
  // Đồng dạng Hy Lạp: ρ (U+03C1), ο (U+03BF), υ (U+03C5),
  // τ (U+03C4), ι (U+03B9).
  '\u03c1r\u03bfd\u03c5c\u03c4\u03b9\u03bfn',
  // Dấu sẵn và dấu tổ hợp (NFKC gộp thành ó/ú).
  'pr\u00f3duction',
  'prod\u00faction',
  'pro\u0301duction',
  'produ\u0301ction',
  // Chữ nhỏ-caps nhìn như production.
  '\u1d18\u0280\u1d0f\u1d05\u1d1c\u1d04\u1d1b\u026a\u1d0f\u0274',
  // Leet: 0 thay o, 1/!/| thay i, 7 thay t.
  'pr0duct10n',
  'pr0duc7i0n',
  'product!on',
  'product|on',
  // Ký tự vô hình/định dạng chèn giữa: ZWSP, BOM, soft
  // hyphen, biến thể chọn.
  'pro\u200bduction',
  'pro\ufeffduction',
  'pro\u00adduction',
  'productio\ufe0fn',
  // Toàn chiều (NFKC) và dấu phân cách như helper secret.
  '\uff50\uff52\uff4f\uff44\uff55\uff43\uff54\uff49\uff4f\uff4e',
  'pro-duction',
  'pro duction',
  'pro.duction',
  // Kết hợp hoa-thường/khoảng trắng cũ với đồng dạng.
  ' \u0420roduction ',
];
const NON_PRODUCTION = [
  'development',
  'Development',
  'test',
  ' test ',
  'staging',
  'prod',
  'pr0d',
  'productionx',
  'xproduction',
  'productions',
  'product',
  'production1',
  '',
  '   ',
];

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 90 S1 — NODE_ENV giả dạng production fail-closed', () => {
  it('mọi biến thể gấp về production đều là vận hành thật', () => {
    for (const variant of VARIANTS) {
      vi.stubEnv('NODE_ENV', variant);
      expect(isProductionEnv(), JSON.stringify(variant)).toBe(true);
    }
    vi.stubEnv('NODE_ENV', 'production');
    expect(isProductionEnv()).toBe(true);
  });

  it('biến thể + thiếu secret mạnh: mọi chốt throw/báo lỗi, không phiên trần, cookie Secure', () => {
    // Tạo phiên trần lúc phát triển để có id thật trình kèm.
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    const { id } = createSession({ userId: 'u-90', userCode: 'NV90' } as never);
    expect(getSession(id)?.userCode).toBe('NV90');

    for (const variant of VARIANTS) {
      vi.stubEnv('NODE_ENV', variant);
      vi.stubEnv('BFF_SESSION_SECRET', '');
      expect(sessionSecret, JSON.stringify(variant)).toThrow(
        /BFF_SESSION_SECRET/,
      );
      expect(productionSessionSecretError(), JSON.stringify(variant)).toMatch(
        /BFF_SESSION_SECRET/,
      );
      expect(productionIdentitySecretError(), JSON.stringify(variant)).toMatch(
        /BFF_SESSION_SECRET/,
      );
      expect(
        () => createSession({ userId: 'u-90', userCode: 'NV90' } as never),
        JSON.stringify(variant),
      ).toThrow(/BFF_SESSION_SECRET/);
      expect(resolvePresentedSessionId(id), JSON.stringify(variant)).toBeNull();
      expect(sessionCookieSecureAttr(), JSON.stringify(variant)).toBe(
        '; Secure',
      );
    }
    destroySession(id);
  });

  it('biến thể + secret thật đủ dài: chạy như production thật', () => {
    for (const variant of VARIANTS) {
      vi.stubEnv('NODE_ENV', variant);
      vi.stubEnv('BFF_SESSION_SECRET', STRONG);
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
      expect(sessionSecret(), JSON.stringify(variant)).toBe(STRONG);
      expect(productionSessionSecretError(), JSON.stringify(variant)).toBeNull();
      expect(productionIdentitySecretError(), JSON.stringify(variant)).toBeNull();
    }
  });

  it('giá trị phát triển/kiểm thử hợp lệ giữ nguyên, []/0/false/null thật không đổi', () => {
    for (const value of NON_PRODUCTION) {
      vi.stubEnv('NODE_ENV', value);
      expect(isProductionEnv(), JSON.stringify(value)).toBe(false);
    }
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    expect(productionSessionSecretError()).toBeNull();
    expect(productionIdentitySecretError()).toBeNull();
    const session = createSession({
      userId: 'u-90',
      userCode: 'NV90',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    expect(sessionCookieValue(session.id)).toBe(session.id);
    expect(sessionCookieSecureAttr()).toBe('');
    expect(getSession(session.id)).toMatchObject({
      userCode: 'NV90',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(session.id);
    expect(isKnownDevSessionSecret(STRONG)).toBe(false);
  });
});
