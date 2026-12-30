import { createHash, createHmac } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  identityVerificationSecrets,
  productionIdentitySecretError,
} from '@/lib/env';
import {
  getTokenSigFields,
  identityPayloadHash,
  identitySigFields,
  stripClientIdentitySignature,
} from '@/lib/identity-sig';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieValue,
  withSessionRefresh,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * Vòng 18 slice S5 web-base-web, nền V2.2 2643fc5c8 — hồi quy
 * phiên trượt (sliding), đích `next` an toàn chống chuyển hướng
 * mở (open-redirect), `identitySig` fail-closed và khóa đếm danh
 * mục kiểm thử (inventory-count).
 *
 * Quy trình 6 bước: (1) Planning — rà session.ts/safe-next.ts/
 * identity-sig.ts cùng test dot3382/dot3384/dot3395/dot3415;
 * (2) Review — tự duyệt phạm vi chỉ file này + sửa nhỏ safe-next
 * nếu test đỏ, không chạm lib cơ sở/ứng dụng của S1; (3)
 * Development — test đỏ trước, sửa tối thiểu; (4) Testing —
 * targeted vitest + tsc, không dựng Next.js, không đăng nhập
 * thật; (5) Review — đọc lại diff, bảo đảm tiếng Việt có dấu;
 * (6) Publishing — chỉ commit trên branch slice, không merge/
 * push (parent tích hợp).
 *
 * Lỗ hổng tìm thấy ở bước rà soát: safe-next kiểm tra `/login`
 * và `/api` trên chuỗi thô, nên đoạn `.`/`..` (kể cả dạng mã hóa
 * `%2e`) lách qua — trình duyệt/Next chuẩn hóa
 * `/co-so/../api/auth/logout` thành `/api/auth/logout` (tự đăng
 * xuất phiên vừa mint) và `/..//host-la` thành `//host-la`.
 * Dấu phân cách mã hóa (`%2f`, `%5c`) trong đường dẫn cũng chưa
 * bị xét. Sửa: chuẩn hóa + giải mã một lần phần đường dẫn để
 * kiểm tra, đích hợp lệ vẫn trả nguyên văn (giữ deep link và
 * tiếng Việt có dấu).
 */
const operator = { userId: 'u-r18-s5', userCode: 'NV18S5', userName: 'Kiểm thử' };
const STRONG = 'round18-s5-secret-du-dai-32-ky-tu-tro-len';
const PREVIOUS = 'round18-s5-previous-secret-32-ky-tu-x';
const TIMESTAMP = '2026-12-30T12:00:00';

function expectedSig(secret: string, parts: string[]): string {
  const canonical = parts.map((p) => `${p.length}:${p}`).join('|');
  return createHmac('sha256', secret).update(canonical).digest('base64url');
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('vòng 18 S5 phiên trượt theo hoạt động', () => {
  it('trượt chuỗi 29 phút ba lần vẫn sống quá 87 phút, để yên 31 phút thì hết hạn', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T08:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    for (let round = 0; round < 3; round += 1) {
      vi.advanceTimersByTime(29 * 60 * 1000);
      expect(getSession(presented)?.userCode).toBe('NV18S5');
    }
    // Đã qua 87 phút kể từ lúc mint nhờ trượt; để yên thêm 31
    // phút (quá cửa sổ trượt 30 phút) thì hết hạn thật.
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getSession(presented)).toBeNull();
    expect(refreshSessionCookieHeader(presented)).toBeNull();
  });

  it('production ký cookie: refresh chỉ nhận bản ký đúng, bản trần/chữ ký giả không trượt không hủy', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T09:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    expect(presented.startsWith(`${id}.`)).toBe(true);

    vi.advanceTimersByTime(61 * 1000);
    // Id trần và chữ ký sửa đều bị từ chối ở đường refresh.
    expect(refreshSessionCookieHeader(id)).toBeNull();
    const tampered = `${presented.slice(0, -1)}${presented.endsWith('A') ? 'B' : 'A'}`;
    expect(refreshSessionCookieHeader(tampered)).toBeNull();
    expect(getSession(id)).toBeNull();
    // Hai lần trình sai không hủy phiên thật.
    const header = refreshSessionCookieHeader(presented);
    expect(header).toContain(`${SESSION_COOKIE}=${presented}`);
    expect(header).toContain('Max-Age=1800');
    expect(header).toContain('; Secure');
    expect(getSession(presented)?.userCode).toBe('NV18S5');
    destroySession(presented);
    expect(getSession(presented)).toBeNull();
  });

  it('withSessionRefresh gắn thêm Set-Cookie không ghi đè cookie cũ, throttle vẫn ép no-store (vòng 30 S5)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T10:00:00+07:00'));
    const { id } = createSession(operator);
    const presented = sessionCookieValue(id);
    const req = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: presented } : undefined,
      },
    };
    const throttled = new Response('ok', {
      headers: { 'Cache-Control': 'private' },
    });
    withSessionRefresh(req, throttled);
    expect(throttled.headers.get('set-cookie')).toBeNull();
    expect(throttled.headers.get('cache-control')).toBe('no-store');

    vi.advanceTimersByTime(61 * 1000);
    const due = new Response('ok', {
      headers: { 'Set-Cookie': 'cookie-khac=1; Path=/' },
    });
    withSessionRefresh(req, due);
    const setCookie = due.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('cookie-khac=1');
    expect(setCookie).toContain(`${SESSION_COOKIE}=${presented}`);
    expect(due.headers.get('cache-control')).toBe('no-store');
    destroySession(presented);
  });

  it('xóa cookie: production có Secure khớp lúc set, ngoài production không Secure', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(clearSessionCookieHeader()).toContain('Max-Age=0');
    expect(clearSessionCookieHeader()).toContain('; Secure');
    vi.stubEnv('NODE_ENV', 'development');
    expect(clearSessionCookieHeader()).not.toContain('Secure');
  });
});

describe('vòng 18 S5 đích next — chuẩn hóa dot-segment và dấu phân cách mã hóa', () => {
  it('đoạn ../. (thô và %2e) dẫn tới /api hoặc /login đều về /', () => {
    for (const next of [
      '/co-so/../api/auth/logout',
      '/co-so/../api/auth/return-sso-home',
      '/co-so/%2e%2e/api/auth/logout',
      '/%2e%2e/api/auth/logout',
      '/.%2e/api/auth/logout',
      '/%2e./login',
      '/co-so/../login',
      '/co-so/%2e%2e/login?next=/co-so',
      '/login/.',
      '/api/.',
      '/..//evil.example',
      '/%2e%2e//evil.example',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
  });

  it('dấu phân cách mã hóa %2f/%5c và ký tự điều khiển C1 trong đường dẫn đều về /', () => {
    for (const next of [
      '/%2f%2fevil.example',
      '/%5cevil.example',
      '/api%2fauth%2flogout',
      '/login%2f..',
      '/co-so%2f..%2flogin',
      '/co-so%09',
      '/co-so\u0085',
      '/co-so\u009f',
      '/co-so%',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
  });

  it('deep link hợp lệ giữ nguyên văn: query mã hóa, tiếng Việt có dấu, đoạn .. nội bộ an toàn', () => {
    expect(resolveSafeNextPath('/co-so?kw=a%2fb')).toBe('/co-so?kw=a%2fb');
    expect(resolveSafeNextPath('/cơ-sở?kw=đơn-vị')).toBe('/cơ-sở?kw=đơn-vị');
    expect(resolveSafeNextPath('/du-lieu-co-ban/%C4%91on-vi')).toBe(
      '/du-lieu-co-ban/%C4%91on-vi',
    );
    expect(resolveSafeNextPath('/co-so/../gioi-thieu')).toBe(
      '/co-so/../gioi-thieu',
    );
    expect(resolveSafeNextPath('/gioi-thieu#phan-1')).toBe('/gioi-thieu#phan-1');
  });
});

describe('vòng 18 S5 identitySig fail-closed', () => {
  it('người ký không bao giờ ký bằng PREVIOUS: hiện tại yếu + previous mạnh -> không ký', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS);
    expect(
      identitySigFields(
        { userCode: '000000', userName: 'Quản trị' },
        'org-1',
        TIMESTAMP,
        'Home_GetVisitNum',
        {},
      ),
    ).toEqual({});
    expect(getTokenSigFields('svc-nextjs', 'a'.repeat(32), 'base.api', TIMESTAMP)).toEqual(
      {},
    );
    expect(identityVerificationSecrets()).toBeNull();
  });

  it('có cả hiện tại và previous: chữ ký khớp hiện tại, không khớp previous', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS);
    const fields = identitySigFields(
      { userCode: '000000', userName: 'Quản trị 😀' },
      'org-1',
      TIMESTAMP,
      'Organize_GetGridJson',
      { keyword: 'cơ sở' },
    );
    const parts = [
      'ohis-next-identity:base-hosp:v2',
      'base.api',
      'Organize_GetGridJson',
      '000000',
      // Tiền tố độ dài tính theo đơn vị UTF-16 (emoji = 2 đơn vị),
      // khớp C# string.Length phía backend verify.
      'Quản trị 😀',
      'org-1',
      TIMESTAMP,
      fields.identityNonce as string,
      identityPayloadHash({ keyword: 'cơ sở' }),
    ];
    expect(fields.identitySig).toBe(expectedSig(STRONG, parts));
    expect(fields.identitySig).not.toBe(expectedSig(PREVIOUS, parts));
  });

  it('production PREVIOUS hỏng -> lỗi cấu hình chặn trước upstream; ngoài production staged', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', 'ngan');
    expect(identityVerificationSecrets()).toBeNull();
    expect(productionIdentitySecretError()).toContain('BFF_SESSION_SECRET');
    vi.stubEnv('NODE_ENV', 'test');
    expect(productionIdentitySecretError()).toBeNull();
    // Ngoài production vẫn không âm thầm coi cửa sổ rotation là mở.
    expect(identityVerificationSecrets()).toBeNull();
  });

  it('GetToken: secret yếu/dev/31 ký tự -> không ký; secret mạnh ràng tài khoản/mật khẩu/loại/mốc thời gian', () => {
    const passwordMd5 = createHash('md5').update('mat-khau-gia').digest('hex');
    for (const weak of ['', 'dev-only-change-me', 'x'.repeat(31)]) {
      vi.stubEnv('BFF_SESSION_SECRET', weak);
      expect(
        getTokenSigFields('svc-nextjs', passwordMd5, 'base.api', TIMESTAMP),
      ).toEqual({});
    }
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const base = getTokenSigFields('svc-nextjs', passwordMd5, 'base.api', TIMESTAMP);
    expect(base.bffSig).toBe(
      expectedSig(STRONG, [
        'ohis-next-gettoken:base-hosp:v1',
        'base.api',
        'svc-nextjs',
        TIMESTAMP,
        base.bffNonce as string,
        createHash('sha256').update(passwordMd5).digest('hex'),
      ]),
    );
    // Đổi bất kỳ trường ràng nào cũng đổi chữ ký (nonce mới mỗi
    // lần nên so qua chữ ký kỳ vọng dựng tay ở trên là chính;
    // ở đây khóa thêm tính duy nhất của nonce).
    const again = getTokenSigFields('svc-nextjs', passwordMd5, 'base.api', TIMESTAMP);
    expect(again.bffNonce).not.toBe(base.bffNonce);
    expect(again.bffSig).not.toBe(base.bffSig);
  });

  it('cắt chữ ký client lồng sâu quá trần: bỏ cả cây con, không để chữ ký giả lọt', () => {
    let deep: Record<string, unknown> = { identitySig: 'gia', v: 1 };
    for (let i = 0; i < 80; i += 1) deep = { child: deep };
    const cleaned = stripClientIdentitySignature({ entity: deep, keyword: 'x' });
    expect(JSON.stringify(cleaned)).not.toContain('gia');
    expect(cleaned.keyword).toBe('x');
  });

  it('hash payload: thứ tự khóa không đổi hash, khóa envelope lồng trong vẫn tính', () => {
    expect(identityPayloadHash({ b: 1, a: 'x' })).toBe(
      identityPayloadHash({ a: 'x', b: 1 }),
    );
    // Chỉ khóa envelope cấp ngoài bị bỏ; khóa cùng tên lồng
    // trong entity là dữ liệu thật nên hash phải khác.
    expect(identityPayloadHash({ entity: { token: 'abc' } })).not.toBe(
      identityPayloadHash({ entity: {} }),
    );
    expect(identityPayloadHash({ token: 'abc' })).toBe(
      identityPayloadHash({}),
    );
  });
});

describe('vòng 18 S5 khóa đếm danh mục kiểm thử', () => {
  it('số file unit thật cập nhật: nền 244 + file này, khóa tối thiểu 245 thay ảnh chụp stale 181', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    // Ảnh chụp trong ma trận (181 file tại dot-3369) đã stale:
    // nền 2643fc5c8 có 244 file, thêm file này là 245. Khóa mức
    // tối thiểu theo số thật để slice song song thêm file không
    // đỏ oan khi parent hợp nhất, nhưng xóa file hàng loạt thì
    // test này đỏ.
    expect(unitFiles).toContain('round18-s5-session-tests.test.ts');
    expect(unitFiles.length).toBeGreaterThanOrEqual(245);

    const e2e = readdirSync(join(root, 'tests/e2e'));
    expect(e2e.filter((f) => f.endsWith('.spec.ts'))).toHaveLength(4);
    expect(e2e.filter((f) => f.endsWith('.setup.ts'))).toHaveLength(3);

    const matrix = readFileSync(join(root, 'docs/review100-matrix.md'), 'utf8');
    const rows = [
      ...matrix.matchAll(
        /^\| (\d+) \| `([A-Za-z]+)\/([A-Za-z]+)` \|.*\| (PASS|PARTIAL|MISSING|BLOCKED) \|/gm,
      ),
    ];
    expect(rows).toHaveLength(131);
  });
});
