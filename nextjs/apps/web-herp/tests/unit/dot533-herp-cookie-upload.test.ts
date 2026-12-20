import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import {
  HERP_UPLOAD_MAX_BYTES,
  HERP_UPLOAD_MAX_MB,
  HERP_UPLOAD_TOO_LARGE_MESSAGE,
  isHerpUploadTooLarge,
} from '@/lib/upload';
import { uploadHerpFile } from '@/lib/herp-api';

/**
 * dot-533 (carry dot-511 #6/#7): clear-cookie Secure ở production, refresh
 * Max-Age theo sliding trong session lib, giới hạn upload thống nhất 5MB.
 * Không đổi auth/allowlist/DEMO fallback/nguoi-dung.
 */
const TTL_MS = 30 * 60 * 1000;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('dot533 clearSessionCookieHeader', () => {
  it('production có Secure, vẫn HttpOnly/SameSite=Lax/Path=/Max-Age=0', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(clearSessionCookieHeader()).toBe(
      `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0; Secure`,
    );
  });

  it('ngoài production không Secure (dev http 127.0.0.1 vẫn xóa được cookie)', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const header = clearSessionCookieHeader();
    expect(header).toBe(`${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
    expect(header).not.toContain('Secure');
  });

  it('sessionCookieHeader kẹp Max-Age không âm khi expiresAt đã qua', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const header = sessionCookieHeader('sid-x', Date.now() - 60_000);
    expect(header).toContain('Max-Age=0');
    expect(header).not.toMatch(/Max-Age=-\d/);
    expect(header).toContain('; Secure');
  });
});

describe('dot533 refreshSessionCookieHeader (sliding Max-Age)', () => {
  it('session sống: header Max-Age ~1800, Secure theo env, và slide expiry server', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.useFakeTimers();
    const t0 = new Date('2026-12-19T10:00:00+07:00').getTime();
    vi.setSystemTime(t0);
    const { id } = createSession({ userCode: '000000' });

    vi.setSystemTime(t0 + 20 * 60 * 1000); // còn 10 phút theo mốc mint
    const header = refreshSessionCookieHeader(id);
    expect(header).toContain(`${SESSION_COOKIE}=${id};`);
    expect(header).toContain('HttpOnly; SameSite=Lax; Path=/');
    expect(header).toContain('Max-Age=1800');
    expect(header).toContain('; Secure');

    // Đã slide: qua mốc hết hạn gốc (t0+30m) session vẫn sống.
    vi.setSystemTime(t0 + TTL_MS + 60 * 1000);
    expect(getSession(id)?.userCode).toBe('000000');
    destroySession(id);
  });

  it('ngoài production refresh không Secure', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const { id } = createSession({ userCode: '000000' });
    const header = refreshSessionCookieHeader(id);
    expect(header).toContain('Max-Age=');
    expect(header).not.toContain('Secure');
    destroySession(id);
  });

  it('id rỗng/lạ -> null, không mint session', () => {
    expect(refreshSessionCookieHeader(undefined)).toBeNull();
    expect(refreshSessionCookieHeader(null)).toBeNull();
    expect(refreshSessionCookieHeader('')).toBeNull();
    expect(refreshSessionCookieHeader('khong-ton-tai')).toBeNull();
    expect(getSession('khong-ton-tai')).toBeNull();
  });

  it('hết hạn -> null và không hồi sinh; destroy rồi refresh -> null', () => {
    vi.useFakeTimers();
    const t0 = new Date('2026-12-19T10:00:00+07:00').getTime();
    vi.setSystemTime(t0);
    const expired = createSession({ userCode: '000000' });
    vi.setSystemTime(t0 + TTL_MS + 1000);
    expect(refreshSessionCookieHeader(expired.id)).toBeNull();
    expect(getSession(expired.id)).toBeNull();
    expect(refreshSessionCookieHeader(expired.id)).toBeNull();

    const alive = createSession({ userCode: '000000' });
    destroySession(alive.id);
    expect(refreshSessionCookieHeader(alive.id)).toBeNull();
  });
});

describe('dot533 upload limit thống nhất 5MB', () => {
  it('hằng số + message cùng một nguồn: 5MB', () => {
    expect(HERP_UPLOAD_MAX_MB).toBe(5);
    expect(HERP_UPLOAD_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(HERP_UPLOAD_TOO_LARGE_MESSAGE).toBe('Tập tin vượt quá kích thước tối đa 5MB');
    expect(HERP_UPLOAD_TOO_LARGE_MESSAGE).toContain(`${HERP_UPLOAD_MAX_MB}MB`);
  });

  it('biên: đúng 5MB qua, 5MB+1 chặn, nhỏ hơn qua', () => {
    expect(isHerpUploadTooLarge(0)).toBe(false);
    expect(isHerpUploadTooLarge(HERP_UPLOAD_MAX_BYTES - 1)).toBe(false);
    expect(isHerpUploadTooLarge(HERP_UPLOAD_MAX_BYTES)).toBe(false);
    expect(isHerpUploadTooLarge(HERP_UPLOAD_MAX_BYTES + 1)).toBe(true);
    expect(isHerpUploadTooLarge(6 * 1024 * 1024)).toBe(true);
  });

  it('uploadHerpFile file >5MB reject message thống nhất, không gọi fetch/upstream', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('fetch không được gọi khi file quá lớn');
    });
    vi.stubGlobal('fetch', fetchMock);
    const big = new File([new Uint8Array(HERP_UPLOAD_MAX_BYTES + 1)], 'giay-phep.pdf');
    const ctx = {
      identity: {
        userCode: '000000', rygh: '', userName: '', deptCode: '',
        deptName: '', staffId: '', warehouseId: '',
      },
      organizeId: 'org-demo',
    };
    await expect(uploadHerpFile('UploadLicenceFile', big, ctx)).rejects.toThrow(
      HERP_UPLOAD_TOO_LARGE_MESSAGE,
    );
    await expect(uploadHerpFile('UploadProductImage', big, ctx)).rejects.toThrow('5MB');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('source-lock: guard kích thước nằm trước getHerpToken trong uploadHerpFile', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/herp-api.ts'), 'utf8');
    const fnStart = src.indexOf('export async function uploadHerpFile');
    expect(fnStart).toBeGreaterThan(-1);
    const body = src.slice(fnStart);
    const guardAt = body.indexOf('isHerpUploadTooLarge(file.size)');
    const tokenAt = body.indexOf('getHerpToken()');
    expect(guardAt).toBeGreaterThan(-1);
    expect(tokenAt).toBeGreaterThan(guardAt);
  });

  it('source-lock: clear/refresh/session cookie dùng chung secureAttr', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/session.ts'), 'utf8');
    expect(src).toContain('function secureAttr()');
    expect(src).toMatch(/clearSessionCookieHeader\(\)[\s\S]*?Max-Age=0\$\{secureAttr\(\)\}/);
    expect(src).toMatch(/refreshSessionCookieHeader[\s\S]*?sessionCookieHeader\(id, rec\.expiresAt\)/);
  });
});
