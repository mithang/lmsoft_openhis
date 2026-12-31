import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as doiMatKhauPost } from '@/app/api/doi-mat-khau/route';
import { baseBffPost } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import {
  AUTH_JSON_MAX_BYTES,
  BASE_JSON_MAX_BYTES,
  readJsonBody,
} from '@/lib/json-body';
import { createSession } from '@/lib/session';

/**
 * Vòng 47 S4 web-base-web — security headers/CSRF/redirect/input
 * validation, nền V2.2 00ea8cbcc.
 *
 * Quy trình: (1) Planning — rà middleware/CSRF (vòng 29/30/39),
 * security-headers (vòng 40), safe-next/sso-home (redirect),
 * mọi route POST đọc body; (2) Review — ba lớp đầu đã fail-closed
 * và có test khóa, defect thật còn lại ở input validation: cả ba
 * đường POST đọc JSON (login chưa xác thực, đổi mật khẩu,
 * /api/base) đều `req.json()` không trần kích thước — Next route
 * handler không tự kẹp body như server action, nên một request
 * JSON hàng trăm MB bị đệm + parse nguyên khối trong tiến trình
 * cổng (VM 8GB dùng chung SQL/Redis/API), và chuỗi username/
 * mật khẩu khổng lồ còn đi thẳng lên CheckPwd upstream vì schema
 * login không có max. Kiểm Origin CSRF không chặn được đường
 * này: client không phải browser tự khai Origin khớp Host là qua
 * cổng CSRF, login vốn không cần phiên. (3) Development — helper
 * readJsonBody đọc stream có trần byte, chặn sớm theo
 * Content-Length, hủy stream khi vượt trần giữa chừng, 413
 * tường minh; (4) Testing — test này + hồi quy CSRF/headers/
 * safe-next/base/must-change, không build, không đăng nhập thật
 * (upstream mock, request quá trần bị chặn trước upstream);
 * (5) Review — diff + tiếng Việt có dấu; (6) Publishing — chỉ
 * commit branch slice, parent merge/push.
 */

const mockCallBase = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/base-api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/base-api')>();
  return { ...mod, callBase: mockCallBase };
});

const mockCheckPwd = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, checkPwd: mockCheckPwd };
});

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function streamRequest(
  chunks: Uint8Array[],
  headers: Record<string, string> = {},
): { headers: Headers; body: ReadableStream<Uint8Array> } {
  return {
    headers: new Headers(headers),
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    }),
  };
}

const enc = (s: string) => new TextEncoder().encode(s);

beforeEach(() => {
  mockCallBase.mockReset();
  mockCallBase.mockResolvedValue([]);
  mockCheckPwd.mockReset();
});

describe('vòng 47 S4 — readJsonBody trần byte fail-closed', () => {
  it('trần khai báo: auth 16KiB, base 1MiB', () => {
    expect(AUTH_JSON_MAX_BYTES).toBe(16 * 1024);
    expect(BASE_JSON_MAX_BYTES).toBe(1024 * 1024);
  });

  it('JSON hợp lệ trong trần đọc nguyên giá trị, kể cả UTF-8 cắt giữa chunk', async () => {
    const bytes = enc(JSON.stringify({ ten: 'Nguyễn Văn Ă' }));
    // Cắt tại byte giữa ký tự nhiều byte: decoder phải ghép đúng.
    const cut = bytes.indexOf(0xaa);
    const req = streamRequest([bytes.slice(0, cut), bytes.slice(cut)]);
    await expect(readJsonBody(req, 1024)).resolves.toEqual({
      ok: true,
      value: { ten: 'Nguyễn Văn Ă' },
    });
  });

  it('đúng trần qua, trần + 1 byte chặn too-large', async () => {
    const atCap = JSON.stringify({ a: 'x'.repeat(100) });
    await expect(
      readJsonBody(streamRequest([enc(atCap)]), enc(atCap).byteLength),
    ).resolves.toMatchObject({ ok: true });
    await expect(
      readJsonBody(streamRequest([enc(atCap)]), enc(atCap).byteLength - 1),
    ).resolves.toEqual({ ok: false, reason: 'too-large' });
  });

  it('Content-Length vượt trần chặn ngay không đọc stream', async () => {
    let readerOpened = false;
    const req = {
      headers: new Headers({ 'content-length': '999999999' }),
      body: {
        getReader() {
          readerOpened = true;
          throw new Error('không được mở reader khi Content-Length đã vượt trần');
        },
      } as unknown as ReadableStream<Uint8Array>,
    };
    await expect(readJsonBody(req, 1024)).resolves.toEqual({
      ok: false,
      reason: 'too-large',
    });
    expect(readerOpened).toBe(false);
  });

  it('Content-Length khai nhỏ hơn thật vẫn bị trần stream chặn giữa chừng và hủy nguồn', async () => {
    let cancelled = false;
    const chunk = enc('x'.repeat(600));
    const req = {
      headers: new Headers({ 'content-length': '10' }),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(chunk);
          controller.enqueue(chunk);
          controller.enqueue(chunk);
        },
        cancel() {
          cancelled = true;
        },
      }),
    };
    await expect(readJsonBody(req, 1024)).resolves.toEqual({
      ok: false,
      reason: 'too-large',
    });
    expect(cancelled).toBe(true);
  });

  it('Content-Length hỏng, JSON hỏng, body rỗng/vắng, UTF-8 hỏng đều invalid', async () => {
    await expect(
      readJsonBody(streamRequest([enc('{}')], { 'content-length': 'abc' }), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest([enc('{khong-phai-json')]), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(readJsonBody(streamRequest([]), 1024)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    });
    await expect(
      readJsonBody({ headers: new Headers(), body: null }, 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
    await expect(
      readJsonBody(streamRequest([new Uint8Array([0x7b, 0xff, 0x7d])]), 1024),
    ).resolves.toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('vòng 47 S4 — wiring ba đường POST đọc JSON', () => {
  it('login body vượt 16KiB -> 413 no-store, không gọi CheckPwd upstream', async () => {
    const res = await loginPost(
      new NextRequest('http://127.0.0.1:3538/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          username: 'x'.repeat(AUTH_JSON_MAX_BYTES),
          password: 'mat-khau-gia-lap',
        }),
      }),
    );
    expect(res.status).toBe(413);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(mockCheckPwd).not.toHaveBeenCalled();
  });

  it('login JSON hỏng vẫn 400 như cũ, không gọi CheckPwd', async () => {
    const res = await loginPost(
      new NextRequest('http://127.0.0.1:3538/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{hong',
      }),
    );
    expect(res.status).toBe(400);
    expect(mockCheckPwd).not.toHaveBeenCalled();
  });

  it('/api/base body vượt 1MiB -> 413, không gọi upstream; chưa phiên vẫn 401 trước khi đọc body', async () => {
    const { id } = createSession({
      userId: 'user-r47-s4',
      userCode: 'NV47S4',
      userName: 'Người kiểm vòng 47 S4',
      organizeId: 'org-r47-s4',
      topOrganizeId: 'top-org-r47-s4',
    });
    const big = JSON.stringify({
      action: 'User_SubmitForm',
      entity: { note: 'x'.repeat(BASE_JSON_MAX_BYTES) },
    });
    const authed = await baseBffPost(
      new NextRequest('http://127.0.0.1:3538/api/base', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE}=${id}`,
        },
        body: big,
      }),
    );
    expect(authed.status).toBe(413);
    expect(mockCallBase).not.toHaveBeenCalled();

    const anon = await baseBffPost(
      new NextRequest('http://127.0.0.1:3538/api/base', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: big,
      }),
    );
    expect(anon.status).toBe(401);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('đổi mật khẩu body vượt 16KiB -> 413, không gọi upstream', async () => {
    const { id } = createSession({
      userId: 'user-r47-s4b',
      userCode: 'NV47S4B',
      userName: 'Người kiểm vòng 47 S4B',
      organizeId: 'org-r47-s4',
      topOrganizeId: 'top-org-r47-s4',
    });
    const res = await doiMatKhauPost(
      new NextRequest('http://127.0.0.1:3538/api/doi-mat-khau', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: `${SESSION_COOKIE}=${id}`,
        },
        body: JSON.stringify({
          newpwd: 'x'.repeat(AUTH_JSON_MAX_BYTES),
          renewpwd: 'x'.repeat(AUTH_JSON_MAX_BYTES),
        }),
      }),
    );
    expect(res.status).toBe(413);
    expect(mockCallBase).not.toHaveBeenCalled();
  });

  it('không route POST nào còn req.json() không trần trong src/app/api + base-bff', () => {
    for (const rel of [
      'src/app/api/auth/login/route.ts',
      'src/app/api/doi-mat-khau/route.ts',
      'src/lib/base-bff.ts',
    ]) {
      expect(readApp(rel)).not.toContain('req.json()');
      expect(readApp(rel)).toContain('readJsonBody');
    }
  });
});
