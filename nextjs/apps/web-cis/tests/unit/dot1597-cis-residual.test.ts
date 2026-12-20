import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  blockedErrorText,
  cleanQueryParam,
  errorText,
  resolveSafeNextPath,
} from '@/lib/text-normalize';
import { baseApiAppId, baseApiUrl, sessionSecret, svcNextjsAccount } from '@/lib/env';
import { createSession, destroySession, getSession } from '@/lib/session';
import { ssoRedisKey, validateSsoToken } from '@/lib/sso-adopt';

/**
 * dot-1597 residual chắc chắn (stacked dot-1578): trim/rỗng còn sót
 * ở query BFF, lỗi hiển thị, env/cookie và deep-link.
 * 1) Query: `sp.get(x) ?? undefined` giữ '   ' — z.coerce.number biến
 *    yzzt trắng thành 0 (lọc nhầm trạng thái Chờ duyệt), page/limit
 *    trắng thành 0 -> 400, enum yzlx/order đệm -> 400, sort trắng
 *    gửi upstream thay mặc định; zyh DRG đệm -> 400 oan; service/
 *    method/slug/action đệm qua min(1) rồi trượt allowlist 403,
 *    slug danh mục đệm -> 404 oan.
 * 2) Lỗi: `json.error ?? fallback`/`|| fallback` với error='   '
 *    hiện hộp lỗi trắng, đệm giữ nguyên văn (mọi component + Sett
 *    msg + panel chặn Encounter/Patient).
 * 3) Env/cookie: URL env đệm fetch lỗi, AppId trắng gửi nguyên văn,
 *    secret trắng thành secret rỗng; cookie session trắng chặn
 *    adopt SSO ở middleware, cookie/token đệm trượt store/Redis.
 *    Mật khẩu/secret giữ nguyên văn, chỉ trắng mới coi thiếu.
 * 4) Deep-link: initial zyh/xm/mzh đệm hiện nguyên văn trong ô,
 *    yzlx đệm rơi tab mặc định cq.
 * 5) resolveSafeNextPath (verify dot-1578 CONDITIONAL): '/\t/evil'
 *    (và \n/\r giữa chuỗi) từng qua guard rồi URL parser xoá ký tự
 *    điều khiển thành '//evil' open-redirect — nay reject [\t\r\n].
 * KcApply wrong-portal giữ blocked không chạm, Shell không chạm.
 * Simulation tĩnh logic cũ khác 33/39 case, 6 case chuẩn không đổi.
 */

describe('dot-1597 cleanQueryParam/errorText/blockedErrorText', () => {
  it('query trắng = thiếu, đệm trim, 0 vẫn giữ', () => {
    expect(cleanQueryParam('   ')).toBeUndefined();
    expect(cleanQueryParam('')).toBeUndefined();
    expect(cleanQueryParam(null)).toBeUndefined();
    expect(cleanQueryParam(' 2 ')).toBe('2');
    expect(cleanQueryParam('0')).toBe('0');
  });

  it('lỗi trắng lùi fallback, đệm trim, lỗi thật giữ nguyên nội dung', () => {
    expect(errorText('Không tải được', '   ')).toBe('Không tải được');
    expect(errorText('Không tải được', null, undefined)).toBe('Không tải được');
    expect(errorText('HTTP 502', '  ', ' Lỗi gốc ')).toBe('Lỗi gốc');
    expect(errorText('HTTP 502', ' Lỗi gốc ')).toBe('Lỗi gốc');
  });

  it('panel chặn: từng phần trắng = thiếu, cả hai thiếu có câu mặc định', () => {
    expect(blockedErrorText('  ', '  ')).toBe('Không tải được dữ liệu');
    expect(blockedErrorText(' Lỗi ', ' chi tiết ')).toBe('Lỗi — chi tiết');
    expect(blockedErrorText('  ', 'chi tiết')).toBe('chi tiết');
    expect(blockedErrorText('Lỗi', null)).toBe('Lỗi');
  });
});

describe('dot-1597 resolveSafeNextPath chặn ký tự điều khiển', () => {
  it('tab/newline/CR giữa chuỗi -> /, path chuẩn/đệm ngoài vẫn nhận', () => {
    expect(resolveSafeNextPath('/\t/evil.example')).toBe('/');
    expect(resolveSafeNextPath('/\n/evil.example')).toBe('/');
    expect(resolveSafeNextPath('/\r/evil.example')).toBe('/');
    expect(resolveSafeNextPath('/dang-ky-kham\t')).toBe('/dang-ky-kham');
    expect(resolveSafeNextPath(' /dang-ky-kham ')).toBe('/dang-ky-kham');
    expect(resolveSafeNextPath('//evil.example/')).toBe('/');
  });
});

describe('dot-1597 env trim/trắng', () => {
  it('URL/AppId/tài khoản đệm trim, trắng = thiếu/mặc định; secret giữ nguyên văn', () => {
    const saved = { ...process.env };
    try {
      process.env.BASE_API_URL = ' http://127.0.0.1:7001/ ';
      expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
      process.env.BASE_API_URL = '   ';
      expect(() => baseApiUrl()).toThrow('Thiếu cấu hình BASE_API_URL');
      process.env.BASE_API_APP_ID = '   ';
      expect(baseApiAppId()).toBe('HIS.BaseAPI');
      process.env.BASE_API_APP_ID = ' CIS ';
      expect(baseApiAppId()).toBe('CIS');
      process.env.SVC_NEXTJS_ACCOUNT = ' svc ';
      expect(svcNextjsAccount()).toBe('svc');
      process.env.BFF_SESSION_SECRET = '   ';
      expect(sessionSecret()).toBe('dev-only-change-me');
      process.env.BFF_SESSION_SECRET = ' secret có đệm ';
      expect(sessionSecret()).toBe(' secret có đệm ');
    } finally {
      process.env = saved;
    }
  });
});

describe('dot-1597 cookie/session/SSO token đệm-trắng', () => {
  it('getSession/destroySession trim id, trắng = không phiên', () => {
    const { id } = createSession({ userCode: '000000' } as never);
    expect(getSession(` ${id} `)?.userCode).toBe('000000');
    expect(getSession('   ')).toBeNull();
    destroySession(` ${id} `);
    expect(getSession(id)).toBeNull();
  });

  it('ssoRedisKey trim token; validate token đệm đọc đúng key, SIDELINED đệm bị đá', async () => {
    expect(ssoRedisKey(' abc ')).toBe('OHIS:abc');
    const seen: string[] = [];
    const client = {
      get: async (k: string) => {
        seen.push(k);
        return JSON.stringify({ UserId: '1', UserCode: '000000' });
      },
      expire: async () => 1,
    };
    expect((await validateSsoToken(' abc ', client))?.userCode).toBe('000000');
    expect(seen).toEqual(['OHIS:abc']);
    const sidelined = { get: async () => ' SIDELINED ', expire: async () => 1 };
    expect(await validateSsoToken('abc', sidelined)).toBeNull();
    expect(await validateSsoToken('   ', client)).toBeNull();
  });
});

describe('dot-1597 guard tĩnh', () => {
  const src = join(process.cwd(), 'src');
  const read = (p: string) => readFileSync(join(src, p), 'utf8');
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );

  it('không còn sp.get ?? undefined ở lis-pacs/y-lenh, không còn json.error ??/||', () => {
    const files = walk(src).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of files) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toMatch(/json\.error (\?\?|\|\|)/);
      expect(s, f).not.toMatch(/body\?\.error \?\?/);
    }
    for (const f of files.filter((x) => x.includes('lis-pacs') || x.includes('y-lenh-noi-tru'))) {
      expect(readFileSync(f, 'utf8'), f).not.toContain("?? undefined");
    }
  });

  it('invoke/write trim schema, middleware cookie trắng, initial deep-link trim', () => {
    expect(read('app/api/cis/invoke/route.ts')).toContain('service: z.string().trim().min(1)');
    expect(read('app/api/cis/write/route.ts')).toContain('slug: z.string().trim().min(1)');
    expect(read('middleware.ts')).toContain('SESSION_COOKIE)?.value?.trim()');
    expect(read('components/PatientRecord360Search.tsx')).toContain('useState(initialZyh.trim())');
    // dot-1756 fix-forward: dot-1696 yzlx qua unambiguousQueryValue
    // (lặp mâu thuẫn không tự chọn tab), vẫn trim trước khớp tab.
    expect(read('app/danh-sach-noi-tru/y-lenh/page.tsx')).toContain("(unambiguousQueryValue(sp.yzlx) ?? '').trim()");
  });
});
