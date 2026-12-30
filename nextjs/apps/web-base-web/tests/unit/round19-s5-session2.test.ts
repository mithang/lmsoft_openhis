import { createHmac } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getTokenSigFields,
  identityPayloadHash,
  identitySigFields,
  stripClientIdentitySignature,
} from '@/lib/identity-sig';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieValue,
  withSessionRefresh,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * Vòng 19 slice S5 web-base-web, nền V2.2 9d8bb916c — hồi quy
 * đợt hai cho phiên (session), `identitySig` và đích `next` an
 * toàn, tiếp nối vòng 18 S5.
 *
 * Quy trình 6 bước: (1) Planning — rà lại session.ts/safe-next.ts/
 * identity-sig.ts đối chiếu bản strip ở base-bff.ts (dot-3383) và
 * test vòng 18; (2) Review — tự duyệt phạm vi chỉ ba lib trên +
 * file test này, không chạm lib cơ sở/ứng dụng của slice khác;
 * (3) Development — test đỏ trước, sửa tối thiểu; (4) Testing —
 * targeted vitest + tsc, không dựng Next.js, không đăng nhập
 * thật; (5) Review — đọc lại diff, bảo đảm tiếng Việt có dấu;
 * (6) Publishing — chỉ commit trên branch slice, không merge/
 * push (parent tích hợp).
 *
 * Ba lỗ hổng tìm thấy ở bước rà soát:
 * - strip ở identity-sig.ts chỉ kẹp độ sâu ở nhánh object, mảng
 *   lồng mảng khoảng 5.000 cấp làm tràn ngăn xếp (RangeError)
 *   thay vì cắt rỗng fail-closed như base-bff; khóa `__proto__`
 *   gán thẳng còn đổi prototype của object kết quả. Hash payload
 *   đệ quy không trần cũng RangeError ở độ sâu lớn.
 * - safe-next chưa xét đoạn đường dẫn kèm tham số `;` (path
 *   param): `/co-so/..;/api/...` và `/login;foo` lọt qua, trong
 *   khi một số proxy chuẩn hóa bỏ phần `;...` rồi mới định tuyến.
 * - session lưu và trả cùng một tham chiếu operator: caller sửa
 *   `isAdministrator`/`roleCodeList` trên object đã nhận là sửa
 *   luôn danh tính trong store của phiên đó.
 */
const STRONG = 'round19-s5-secret-du-dai-32-ky-tu-tro-len';
const STRONG_B = 'round19-s5-secret-khac-du-dai-32-ky-tu-x';
const TIMESTAMP = '2026-12-30T13:00:00';

function expectedSig(secret: string, parts: string[]): string {
  const canonical = parts.map((p) => `${p.length}:${p}`).join('|');
  return createHmac('sha256', secret).update(canonical).digest('base64url');
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('vòng 19 S5 identitySig — strip/hash không tràn ngăn xếp, không đổi prototype', () => {
  it('mảng lồng mảng 5.000 cấp: cắt rỗng fail-closed, chữ ký giả không lọt, không ném', () => {
    let deep: unknown = { identitySig: 'gia', identityNonce: 'gia', v: 1 };
    for (let i = 0; i < 5000; i += 1) deep = [deep];
    const cleaned = stripClientIdentitySignature({ entity: deep, keyword: 'x' });
    expect(cleaned.keyword).toBe('x');
    expect(JSON.stringify(cleaned)).not.toContain('gia');
  });

  it('lồng hỗn hợp mảng/object quá trần vẫn cắt, khóa hợp lệ nông giữ nguyên', () => {
    let deep: unknown = { identitySig: 'gia' };
    for (let i = 0; i < 200; i += 1) deep = i % 2 ? { child: deep } : [deep];
    const cleaned = stripClientIdentitySignature({
      rows: [{ Name: 'Khoa Nội', identityNonce: 'gia' }],
      entity: deep,
    });
    expect(cleaned.rows).toEqual([{ Name: 'Khoa Nội' }]);
    expect(JSON.stringify(cleaned)).not.toContain('gia');
  });

  it('khóa __proto__ bị bỏ mọi cấp: prototype kết quả và toàn cục không đổi', () => {
    const payload = JSON.parse(
      '{"__proto__":{"polluted":"x"},"keyword":"y","entity":{"__proto__":{"polluted":"z"},"Name":"Khoa"}}',
    ) as Record<string, unknown>;
    const cleaned = stripClientIdentitySignature(payload) as Record<
      string,
      unknown
    >;
    expect(Object.keys(cleaned).sort()).toEqual(['entity', 'keyword']);
    expect(cleaned.polluted).toBeUndefined();
    expect((cleaned.entity as Record<string, unknown>).polluted).toBeUndefined();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(JSON.stringify(cleaned)).not.toContain('polluted');
    // Hash cấp ngoài cũng bỏ __proto__ thay vì gán đổi prototype:
    // cùng hash với payload không có khóa đó ở cấp ngoài (khóa
    // lồng trong entity vẫn tính vào hash — đường envelope thật
    // strip trước khi ký nên bản đã cắt không còn khóa nào).
    expect(identityPayloadHash(payload)).toBe(
      identityPayloadHash(
        JSON.parse(
          '{"keyword":"y","entity":{"__proto__":{"polluted":"z"},"Name":"Khoa"}}',
        ) as Record<string, unknown>,
      ),
    );
    expect(identityPayloadHash(stripClientIdentitySignature(payload))).toBe(
      identityPayloadHash({ keyword: 'y', entity: { Name: 'Khoa' } }),
    );
  });

  it('cấu trúc vòng/dùng chung tham chiếu: strip không đệ quy vô hạn', () => {
    const shared: Record<string, unknown> = { Name: 'Khoa', identitySig: 'gia' };
    const cyclic: Record<string, unknown> = { Name: 'Vòng' };
    cyclic.self = cyclic;
    const cleaned = stripClientIdentitySignature({
      a: shared,
      b: shared,
      cyclic,
    }) as Record<string, Record<string, unknown>>;
    expect(cleaned.a).toEqual({ Name: 'Khoa' });
    expect(cleaned.b).toEqual({ Name: 'Khoa' });
    expect(cleaned.cyclic.Name).toBe('Vòng');
    expect(
      (cleaned.cyclic.self as Record<string, unknown>).Name,
    ).toBe('Vòng');
  });

  it('hash payload lồng quá sâu ném TypeError tường minh, không RangeError tràn ngăn xếp', () => {
    let deep: Record<string, unknown> = { v: 1 };
    for (let i = 0; i < 5000; i += 1) deep = { child: deep };
    expect(() => identityPayloadHash(deep)).toThrow(TypeError);
    expect(() => identityPayloadHash(deep)).not.toThrow(RangeError);
    // Đường envelope thật cắt trước khi ký nên vẫn ký được:
    // payload đã strip bị kẹp độ sâu, hash trên bản đã cắt.
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const fields = identitySigFields(
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      TIMESTAMP,
      'Organize_GetGridJson',
      stripClientIdentitySignature(deep),
    );
    expect(fields.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('nonce 128-bit duy nhất qua 200 lần ký, đúng định dạng base64url 22 ký tự', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const nonces = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      const nonce =
        i % 2
          ? identitySigFields(
              { userCode: '000000', userName: 'Quản trị' },
              'org-1',
              TIMESTAMP,
              'Home_GetVisitNum',
              {},
            ).identityNonce
          : getTokenSigFields('svc-nextjs', 'a'.repeat(32), 'base.api', TIMESTAMP)
              .bffNonce;
      expect(nonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
      nonces.add(nonce as string);
    }
    expect(nonces.size).toBe(200);
  });

  it('tiền tố độ dài canonical chống nhập nhằng ranh giới trường danh tính', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const a = identitySigFields(
      { userCode: 'ab', userName: 'c' },
      'org-1',
      TIMESTAMP,
      'Home_GetVisitNum',
      {},
    );
    const hash = identityPayloadHash({});
    const partsA = [
      'ohis-next-identity:base-hosp:v2', 'base.api', 'Home_GetVisitNum',
      'ab', 'c', 'org-1', TIMESTAMP, a.identityNonce as string, hash,
    ];
    const partsB = [
      'ohis-next-identity:base-hosp:v2', 'base.api', 'Home_GetVisitNum',
      'a', 'bc', 'org-1', TIMESTAMP, a.identityNonce as string, hash,
    ];
    expect(a.identitySig).toBe(expectedSig(STRONG, partsA));
    // Cùng nonce mà chia ranh giới khác thì chữ ký phải khác:
    // không thể transplant chữ ký sang danh tính chia khác.
    expect(a.identitySig).not.toBe(expectedSig(STRONG, partsB));
  });
});

describe('vòng 19 S5 đích next — đoạn kèm tham số ; (path param)', () => {
  it('đoạn ../. kèm ; và /login;/api; (thô lẫn mã hóa %3b) đều về /', () => {
    for (const next of [
      '/co-so/..;/api/auth/logout',
      '/co-so/.;/api/auth/logout',
      '/%2e%2e;/api/auth/logout',
      '/co-so/%2e%2e%3b/api/auth/logout',
      '/co-so/..%3bjsessionid=1/api/auth/logout',
      '/login;foo',
      '/login%3bfoo',
      '/api;foo/auth/logout',
      '/co-so/../login;foo',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
  });

  it('dấu ; hợp lệ ngoài đoạn cấm vẫn giữ nguyên văn, kể cả trong query', () => {
    expect(resolveSafeNextPath('/du-lieu-co-ban;tab=1')).toBe(
      '/du-lieu-co-ban;tab=1',
    );
    expect(resolveSafeNextPath('/co-so?kw=a;b')).toBe('/co-so?kw=a;b');
    expect(resolveSafeNextPath('/loginx;foo')).toBe('/loginx;foo');
    expect(resolveSafeNextPath('/apiary;foo')).toBe('/apiary;foo');
  });

  it('mã hóa chữ cái vùng cấm và mã hóa hai lần đoạn chấm vẫn về /', () => {
    for (const next of [
      '/%6cogin',
      '/%6Cogin?next=/co-so',
      '/%61pi/auth/logout',
      '/%252e%252e/api/auth/logout',
      '/co-so/%252e%252e/login',
    ]) {
      expect(resolveSafeNextPath(next), next).toBe('/');
    }
    // CRLF mã hóa trong query giữ nguyên dạng mã hóa (an toàn
    // trong header), hash chứa // vẫn là đích nội bộ.
    expect(resolveSafeNextPath('/co-so?x=%0d%0a')).toBe('/co-so?x=%0d%0a');
    expect(resolveSafeNextPath('/co-so#//evil.example')).toBe(
      '/co-so#//evil.example',
    );
  });
});

describe('vòng 19 S5 phiên — cách ly biến đổi, biên hết hạn, rotation', () => {
  it('sửa operator sau khi mint/sau khi nhận không sửa danh tính trong store', () => {
    const operator = {
      userId: 'u-r19',
      userCode: 'NV19',
      userName: 'Kiểm thử',
      isAdministrator: false,
      roleCodeList: ['NV'],
    };
    const { id } = createSession(operator);
    operator.isAdministrator = true;
    operator.roleCodeList.push('ADMIN');
    const first = getSession(id);
    expect(first?.isAdministrator).toBe(false);
    expect(first?.roleCodeList).toEqual(['NV']);
    if (first) {
      first.isAdministrator = true;
      first.roleCodeList?.push('ADMIN');
      first.userCode = '000000';
    }
    const second = getSession(id);
    expect(second?.isAdministrator).toBe(false);
    expect(second?.roleCodeList).toEqual(['NV']);
    expect(second?.userCode).toBe('NV19');
    destroySession(id);
  });

  it('biên hết hạn: đúng mốc 30 phút còn sống và trượt, quá 1 mili giây thì hết hạn', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T08:00:00+07:00'));
    const { id } = createSession({ userCode: 'NV19B' });
    vi.advanceTimersByTime(30 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('NV19B');
    vi.advanceTimersByTime(30 * 60 * 1000 + 1);
    expect(getSession(id)).toBeNull();
    expect(refreshSessionCookieHeader(id)).toBeNull();
  });

  it('hai phiên độc lập: throttle refresh theo từng phiên, hủy phiên này không đụng phiên kia', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T09:00:00+07:00'));
    const a = createSession({ userCode: 'NV19A' });
    vi.advanceTimersByTime(30 * 1000);
    const b = createSession({ userCode: 'NV19C' });
    vi.advanceTimersByTime(31 * 1000);
    // A đã qua throttle 60 giây kể từ lúc mint, B mới 31 giây.
    expect(refreshSessionCookieHeader(a.id)).toContain(SESSION_COOKIE);
    expect(refreshSessionCookieHeader(b.id)).toBeNull();
    destroySession(a.id);
    expect(getSession(a.id)).toBeNull();
    expect(getSession(b.id)?.userCode).toBe('NV19C');
    destroySession(b.id);
  });

  it('production: chữ ký giả không hủy được phiên, id trần UUID vẫn hủy được (logout cookie cũ)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const { id } = createSession({ userCode: 'NV19D' });
    const presented = sessionCookieValue(id);
    const tampered = `${presented.slice(0, -1)}${presented.endsWith('A') ? 'B' : 'A'}`;
    destroySession(tampered);
    expect(getSession(presented)?.userCode).toBe('NV19D');
    destroySession(id);
    expect(getSession(presented)).toBeNull();
  });

  it('đổi secret ký cookie: cookie cũ bị từ chối nhưng không bị hủy, quay lại secret cũ thì sống', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const { id } = createSession({ userCode: 'NV19E' });
    const presented = sessionCookieValue(id);
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_B);
    expect(getSession(presented)).toBeNull();
    expect(refreshSessionCookieHeader(presented)).toBeNull();
    destroySession(presented);
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    expect(getSession(presented)?.userCode).toBe('NV19E');
    destroySession(presented);
  });

  it('withSessionRefresh cookie thiếu/rác: response giữ nguyên, không gắn cookie không ép no-store', () => {
    for (const value of [undefined, '', 'rác; Domain=evil.example', 'a'.repeat(300)]) {
      const req = {
        cookies: {
          get: (name: string) =>
            name === SESSION_COOKIE && value !== undefined
              ? { value }
              : undefined,
        },
      };
      const res = new Response('ok', {
        headers: { 'Cache-Control': 'private' },
      });
      withSessionRefresh(req, res);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(res.headers.get('cache-control')).toBe('private');
    }
  });
});

describe('vòng 19 S5 khóa đếm danh mục kiểm thử', () => {
  it('số file unit tối thiểu theo nền 9d8bb916c cộng file này', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
    const unitFiles = readdirSync(join(root, 'tests/unit')).filter((f) =>
      f.endsWith('.test.ts'),
    );
    // Nền 9d8bb916c có 249 file unit, thêm file này là 250. Khóa
    // mức tối thiểu để slice song song thêm file không đỏ oan khi
    // parent hợp nhất, nhưng xóa file hàng loạt thì test này đỏ.
    expect(unitFiles).toContain('round19-s5-session2.test.ts');
    expect(unitFiles.length).toBeGreaterThanOrEqual(250);
  });
});
