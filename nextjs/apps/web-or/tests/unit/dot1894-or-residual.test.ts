import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  authCenterUrl,
  baseApiUrl,
  manageApiUrl,
  orApiUrl,
  redisUrl,
  ssoUrl,
} from '@/lib/env';
import { resolveSsoLoginUrl } from '@/lib/safe-next';

/**
 * dot-1894 OR residual (stacked dot-1885 2c64b084a, base V2.2
 * 544f734ca; dot-1885-verify PASS, 2 residual tùy chọn mục 5):
 * - resolveSsoLoginUrl('/') -> '' -> href '/Login/Index' tương đối
 *   cùng origin thay vì cổng SSO; strip xong rỗng phải về mặc định.
 * - playwright.config OR_E2E_BASE_URL chưa trim (bản sao sót trim
 *   env dot-1879/1885): env đệm/trắng/'/' qua `??` hỏng baseURL oan.
 * - Cùng lớp ở lib/env: 6 URL server (BASE_API/SSO/AUTHCENTER/REDIS/
 *   MANAGE/OR_API) env '/'/'///' trim còn '/' truthy qua guard thiếu
 *   cấu hình rồi strip thành '' — downstream fetch URL rỗng/tương
 *   đối hoặc Redis '' thay vì báo thiếu cấu hình rõ ràng. Strip xong
 *   rỗng = thiếu như chưa đặt; URL thật/đệm/path con giữ nguyên.
 * Không chạm users.ts/or-api.ts/baseapi.ts/Shell/HO71/allowlist/
 * backend, Lưu mẫu phí/BedCode write, svcOrganizeId fallback,
 * foldText trùng (parent quyết); secret/mật khẩu env nguyên văn;
 * không probe GetNewFieldUniqueValueDB.
 */

const URL_ENVS = [
  ['BASE_API_URL', baseApiUrl, 'http://127.0.0.1:7001'],
  ['SSO_URL', ssoUrl, 'http://127.0.0.1:5208'],
  ['AUTHCENTER_URL', authCenterUrl, 'http://127.0.0.1:8015'],
  ['REDIS_URL', redisUrl, 'redis://127.0.0.1:6379'],
  ['MANAGE_API_URL', manageApiUrl, 'http://127.0.0.1:8016'],
  ['OR_API_URL', orApiUrl, 'http://127.0.0.1:5331'],
] as const;

const saved = new Map<string, string | undefined>();
afterEach(() => {
  for (const [name] of URL_ENVS) {
    const v = saved.get(name);
    if (v === undefined) delete process.env[name];
    else process.env[name] = v;
  }
  saved.clear();
});
function setEnv(name: string, value: string | undefined) {
  if (!saved.has(name)) saved.set(name, process.env[name]);
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

describe('dot-1894 OR residual', () => {
  it('env URL server suy biến / báo thiếu cấu hình, URL thật giữ nguyên', () => {
    for (const [name, fn, example] of URL_ENVS) {
      // Suy biến: trước đây trả '' lọt guard, nay throw như chưa đặt.
      for (const bad of ['/', '///', ' / ', undefined, '', '   ']) {
        setEnv(name, bad);
        expect(() => fn()).toThrow(`Thiếu cấu hình ${name} (vd ${example})`);
      }
      // Thật không đệm / đệm khoảng trắng / `/` cuối / path con.
      setEnv(name, example);
      expect(fn()).toBe(example);
      setEnv(name, `  ${example}///  `);
      expect(fn()).toBe(example);
      setEnv(name, `${example}/sub/`);
      expect(fn()).toBe(`${example}/sub`);
    }
  });

  it('resolveSsoLoginUrl suy biến / về mặc định, href không tương đối', () => {
    for (const bad of ['/', '///', ' / ', '', '   ', null, undefined]) {
      expect(resolveSsoLoginUrl(bad)).toBe('http://127.0.0.1:5208');
    }
    expect(`${resolveSsoLoginUrl('/')}/Login/Index`).toBe(
      'http://127.0.0.1:5208/Login/Index',
    );
    expect(resolveSsoLoginUrl(' https://bv.example.vn/sso/// ')).toBe(
      'https://bv.example.vn/sso',
    );
  });

  it('playwright OR_E2E_BASE_URL trim/strip, trắng/suy biến về mặc định', () => {
    const config = readFileSync(
      join(process.cwd(), 'playwright.config.ts'),
      'utf8',
    );
    expect(config).toContain(
      "process.env.OR_E2E_BASE_URL?.trim().replace(/\\/+$/, '') ||",
    );
    expect(config).toContain("'http://127.0.0.1:3531'");
    // Needle âm chỉ đếm trong playwright.config.ts (chuỗi nằm trong
    // file test này, không nằm trong config) — không tự hủy.
    const rawEnv =
      "process.env.OR_E2E_BASE_URL ?? 'http://127.0.0.1:3531'";
    expect(config.split(rawEnv).length - 1).toBe(0);
    // Mô phỏng đúng biểu thức config: đệm/trắng/suy biến/thật.
    const resolve = (raw: string | undefined) =>
      raw?.trim().replace(/\/+$/, '') || 'http://127.0.0.1:3531';
    expect(resolve(undefined)).toBe('http://127.0.0.1:3531');
    expect(resolve('   ')).toBe('http://127.0.0.1:3531');
    expect(resolve('/')).toBe('http://127.0.0.1:3531');
    expect(resolve(' http://127.0.0.1:3531/// ')).toBe(
      'http://127.0.0.1:3531',
    );
    expect(resolve('http://127.0.0.1:9999')).toBe('http://127.0.0.1:9999');
  });
});
