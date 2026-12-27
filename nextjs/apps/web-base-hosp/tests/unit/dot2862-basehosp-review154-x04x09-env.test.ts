import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  authCenterUrl,
  baseApiUrl,
  hospApiUrl,
  manageApiUrl,
  redisUrl,
  settApiUrl,
  ssoUrl,
  svcNextjsAccount,
  svcNextjsPassword,
} from '@/lib/env';

/**
 * dot-2862 (review154 slice4b, X-04/X-09 residual env credential/URL).
 * Quy trình 6 bước, senior tự approve (audit slice4 r154):
 * - Planning/Review: svcNextjsAccount/Password trả env nguyên trạng —
 *   credential đệm trắng (lỗi cấu hình deploy) gửi sai credential,
 *   password chỉ-whitespace qua cổng "đã cấu hình". Getter URL chỉ
 *   cắt slash cuối, không kiểm scheme — env gõ nhầm scheme/host vẫn
 *   được tin làm đích BFF (biên tin cậy X-09).
 * - Quyết định senior: trim + fail-closed rỗng-sau-trim cho svc
 *   credential (nhất quán sessionSecret/identitySigningSecret
 *   dot-2801); URL backend bắt buộc http/https + có host, Redis
 *   bắt buộc redis/rediss + có host; trim hai đầu, giữ nguyên cấu
 *   hình đúng hiện tại (kể cả path prefix), cắt slash cuối như cũ.
 *   Không echo giá trị env trong lỗi (URL có thể chứa credential).
 * - Residual rotation: dual-credential/rotation thật cần
 *   backend/AuthCenter chấp nhận song song + quy trình vận hành —
 *   ngoài allowed path, ghi rõ trong report, không tự chế.
 * - Testing: FAIL-on-base -> PASS, targeted + eslint, 0 login/DB.
 */

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('dot2862 svc credential trim + rỗng-sau-trim (X-09)', () => {
  it('account/password đệm trắng được trim trước khi dùng', () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '  svc-nextjs  ');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', '\t mat-khau-dich-vu \n');
    expect(svcNextjsAccount()).toBe('svc-nextjs');
    expect(svcNextjsPassword()).toBe('mat-khau-dich-vu');
  });

  it('account/password chỉ-whitespace fail-closed như chưa cấu hình', () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '   ');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', ' \t\n ');
    expect(() => svcNextjsAccount()).toThrow(/SVC_NEXTJS_ACCOUNT/);
    expect(() => svcNextjsPassword()).toThrow(/SVC_NEXTJS_PASSWORD/);
  });

  it('thiếu hẳn env vẫn throw rõ tên biến', () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', '');
    expect(() => svcNextjsAccount()).toThrow(/SVC_NEXTJS_ACCOUNT/);
    expect(() => svcNextjsPassword()).toThrow(/SVC_NEXTJS_PASSWORD/);
  });
});

const HTTP_GETTERS = [
  ['BASE_API_URL', baseApiUrl],
  ['SSO_URL', ssoUrl],
  ['AUTHCENTER_URL', authCenterUrl],
  ['SETT_API_URL', settApiUrl],
  ['MANAGE_API_URL', manageApiUrl],
  ['HOSP_API_URL', hospApiUrl],
] as const;

describe('dot2862 getter URL backend validate scheme (X-09)', () => {
  it('cấu hình đúng http/https giữ nguyên, trim + cắt slash cuối', () => {
    for (const [name, getter] of HTTP_GETTERS) {
      vi.stubEnv(name, '  http://127.0.0.1:7001/  ');
      expect(getter()).toBe('http://127.0.0.1:7001');
      vi.stubEnv(name, 'https://backend.example.test:8443/prefix///');
      expect(getter()).toBe('https://backend.example.test:8443/prefix');
    }
  });

  it('scheme lạ / thiếu scheme / không phải URL bị chặn, lỗi không echo giá trị', () => {
    for (const [name, getter] of HTTP_GETTERS) {
      for (const bad of [
        'ftp://10.9.8.7:7001',
        'file:///etc/passwd',
        'javascript:alert(1)',
        '10.9.8.7:7001',
        '//10.9.8.7:7001',
        'http://:7001',
        'khong-phai-url',
      ]) {
        vi.stubEnv(name, bad);
        expect(() => getter(), `${name}=${bad}`).toThrow(new RegExp(name));
        try {
          getter();
        } catch (e) {
          expect(String(e)).not.toContain(bad);
        }
      }
    }
  });

  it('URL chứa userinfo (credential nhúng) bị chặn cho backend HTTP', () => {
    for (const [name, getter] of HTTP_GETTERS) {
      vi.stubEnv(name, 'http://svc:mat-khau-nhung@127.0.0.1:7001');
      expect(() => getter(), name).toThrow(new RegExp(name));
      try {
        getter();
      } catch (e) {
        expect(String(e)).not.toContain('mat-khau-nhung');
      }
    }
  });

  it('rỗng / chỉ-whitespace fail-closed như chưa cấu hình', () => {
    for (const [name, getter] of HTTP_GETTERS) {
      vi.stubEnv(name, '   ');
      expect(() => getter(), name).toThrow(new RegExp(name));
    }
  });

  it('redisUrl chỉ nhận redis/rediss có host, giữ userinfo Redis hợp lệ', () => {
    vi.stubEnv('REDIS_URL', '  redis://127.0.0.1:6379/  ');
    expect(redisUrl()).toBe('redis://127.0.0.1:6379');
    vi.stubEnv('REDIS_URL', 'rediss://:mat-khau-redis@redis.example.test:6380');
    expect(redisUrl()).toBe('rediss://:mat-khau-redis@redis.example.test:6380');
    for (const bad of ['http://127.0.0.1:6379', '127.0.0.1:6379', 'redis://', '   ']) {
      vi.stubEnv('REDIS_URL', bad);
      expect(() => redisUrl(), bad).toThrow(/REDIS_URL/);
    }
  });
});
