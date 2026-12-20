import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  authCenterUrl,
  baseApiAppId,
  baseApiUrl,
  manageApiUrl,
  orApiUrl,
  redisPassword,
  redisUrl,
  sessionSecret,
  ssoUrl,
  svcNextjsAccount,
  svcNextjsPassword,
} from '@/lib/env';
import { joinFormulationUsage, splitYfCodes } from '@/lib/drug-usage-dict';
import type { DrugFormulationUsage, DrugUsage } from '@his-next/shared-types';

/**
 * dot-1879 OR residual (stacked dot-1873 d1ad0c60d, base V2.2
 * 544f734ca; dot-1873-verify-report PASS, không fix-forward bắt buộc).
 * - Env URL/AppId/tài khoản dịch vụ đệm khoảng trắng qua guard truthy
 *   rồi fetch/AppId/Account trần hỏng oan; env toàn khoảng trắng
 *   không báo thiếu cấu hình mà lỗi URL downstream. Bản sao sót trim
 *   SVC_NEXTJS_ACCOUNT ở user-token (đường OR.API qua svcNextjsAccount
 *   chưa trim). Trim định danh/URL, trắng = thiếu; mật khẩu/secret
 *   giữ nguyên văn tuyệt đối.
 * - Mã lặp trong chuỗi yfCode đếm trùng usageCount, hiện tên cách
 *   dùng trùng và lệch yplxDominant (mã đông y lặp thắng tây y thật).
 *   Dedupe không phân biệt hoa/thường giữ mục đầu như catalog
 *   dot-1776/join dot-1768.
 * Không chạm users.ts/or-api.ts/baseapi.ts/Shell/HO71/allowlist/
 * backend, Lưu mẫu phí/BedCode write, svcOrganizeId fallback,
 * foldText trùng; không probe GetNewFieldUniqueValueDB.
 * Payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const ENV_KEYS = [
  'BASE_API_URL',
  'BASE_API_APP_ID',
  'SSO_URL',
  'AUTHCENTER_URL',
  'REDIS_URL',
  'REDIS_PASSWORD',
  'BFF_SESSION_SECRET',
  'MANAGE_API_URL',
  'OR_API_URL',
  'SVC_NEXTJS_ACCOUNT',
  'SVC_NEXTJS_PASSWORD',
] as const;
const savedEnv = new Map(ENV_KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  for (const k of ENV_KEYS) {
    const v = savedEnv.get(k);
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe('dot-1879 OR residual', () => {
  it('env URL/AppId/account trim, trắng = thiếu, secret nguyên văn', () => {
    const env = read('src/lib/env.ts');
    // dot-1902 fix-forward CONDITIONAL verify dot-1894 mục 3: refactor
    // envUrl(name, example) ở dot-1894 làm needle process.env.<KEY>
    // của 6 URL biến mất (count=0, vitest đỏ xác định) — khóa đúng
    // dạng envUrl('<KEY>', '<example>') cho đủ 6 URL + thân envUrl
    // trim/strip dùng chung; account vẫn needle trực tiếp như cũ.
    for (const [key, example] of [
      ['BASE_API_URL', 'http://127.0.0.1:7001'],
      ['SSO_URL', 'http://127.0.0.1:5208'],
      ['AUTHCENTER_URL', 'http://127.0.0.1:8015'],
      ['REDIS_URL', 'redis://127.0.0.1:6379'],
      ['MANAGE_API_URL', 'http://127.0.0.1:8016'],
      ['OR_API_URL', 'http://127.0.0.1:5331'],
    ]) {
      expect(env).toContain(`envUrl('${key}', '${example}')`);
    }
    expect(env).toContain("process.env[name]?.trim().replace(/\\/+$/, '')");
    expect(env).toContain('process.env.SVC_NEXTJS_ACCOUNT?.trim()');
    expect(env).toContain("process.env.BASE_API_APP_ID?.trim() || 'HIS.BaseAPI'");
    // Secret không bị trim (biểu thức cũ nguyên văn).
    expect(env).toContain("return process.env.REDIS_PASSWORD || '';");
    expect(env).toContain("return process.env.BFF_SESSION_SECRET || 'dev-only-change-me';");
    expect(env).not.toContain('REDIS_PASSWORD?.trim()');
    expect(env).not.toContain('SVC_NEXTJS_PASSWORD?.trim()');
    expect(env).not.toContain('BFF_SESSION_SECRET?.trim()');

    process.env.BASE_API_URL = '  http://127.0.0.1:7001/ ';
    expect(baseApiUrl()).toBe('http://127.0.0.1:7001');
    process.env.SSO_URL = '\thttp://127.0.0.1:5208\n';
    expect(ssoUrl()).toBe('http://127.0.0.1:5208');
    process.env.AUTHCENTER_URL = ' http://127.0.0.1:8015 ';
    expect(authCenterUrl()).toBe('http://127.0.0.1:8015');
    process.env.REDIS_URL = ' redis://127.0.0.1:6379 ';
    expect(redisUrl()).toBe('redis://127.0.0.1:6379');
    process.env.MANAGE_API_URL = ' http://127.0.0.1:8016 ';
    expect(manageApiUrl()).toBe('http://127.0.0.1:8016');
    process.env.OR_API_URL = ' http://127.0.0.1:5331 ';
    expect(orApiUrl()).toBe('http://127.0.0.1:5331');
    process.env.SVC_NEXTJS_ACCOUNT = ' svc-nextjs ';
    expect(svcNextjsAccount()).toBe('svc-nextjs');
    process.env.BASE_API_APP_ID = ' OR ';
    expect(baseApiAppId()).toBe('OR');

    // Toàn khoảng trắng = thiếu cấu hình (lỗi rõ ràng như chưa đặt),
    // AppId trắng về mặc định cũ.
    process.env.BASE_API_URL = '   ';
    expect(() => baseApiUrl()).toThrow('Thiếu cấu hình BASE_API_URL');
    process.env.SVC_NEXTJS_ACCOUNT = '  ';
    expect(() => svcNextjsAccount()).toThrow('Thiếu cấu hình SVC_NEXTJS_ACCOUNT');
    process.env.BASE_API_APP_ID = '   ';
    expect(baseApiAppId()).toBe('HIS.BaseAPI');

    // Mật khẩu/secret giữ nguyên văn kể cả đệm khoảng trắng.
    process.env.REDIS_PASSWORD = ' pass ';
    expect(redisPassword()).toBe(' pass ');
    process.env.BFF_SESSION_SECRET = ' secret ';
    expect(sessionSecret()).toBe(' secret ');
    process.env.SVC_NEXTJS_PASSWORD = ' svc-pass ';
    expect(svcNextjsPassword()).toBe(' svc-pass ');
  });

  it('splitYfCodes dedupe mã lặp, yplxDominant không bị mã lặp làm lệch', () => {
    expect(splitYfCodes('5,402,601')).toEqual(['5', '402', '601']);
    expect(splitYfCodes(' 1 , 2 ,,')).toEqual(['1', '2']);
    expect(splitYfCodes('604,604,1')).toEqual(['604', '1']);
    expect(splitYfCodes('Ab, aB ,ab,CD')).toEqual(['Ab', 'CD']);
    expect(splitYfCodes(null)).toEqual([]);
    expect(splitYfCodes('')).toEqual([]);

    const usage = (yfCode: string, yfmc: string, yplx: string): DrugUsage => ({
      yfId: `id-${yfCode}`,
      yfCode,
      yfmc,
      py: '',
      px: 1,
      yplx,
      zt: '1',
    });
    const usages = [usage('604', 'May sac thuoc', '2'), usage('1', 'Uong', '1')];
    const forms: DrugFormulationUsage[] = [{ jxCode: 'x', yfCode: '604,604,1', zt: '1' }];
    const [joined] = joinFormulationUsage(forms, usages);
    expect(joined.yfCodes).toEqual(['604', '1']);
    expect(joined.yfNames).toEqual(['May sac thuoc', 'Uong']);
    expect(joined.usageCount).toBe(2);
    // Hòa 1-1 giữ mã đầu như cũ, không còn đông y thắng nhờ lặp mã.
    expect(joined.yplxDominant).toBe('2');
    const [joined2] = joinFormulationUsage(
      [{ jxCode: 'y', yfCode: '1,604,604', zt: '1' }],
      usages,
    );
    expect(joined2.yplxDominant).toBe('1');
    expect(joined2.usageCount).toBe(2);
  });
});
