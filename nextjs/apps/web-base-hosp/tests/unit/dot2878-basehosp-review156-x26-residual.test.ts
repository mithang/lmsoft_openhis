import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-2878 review156 slice6b X-26 residual (thiết kế slice6 đã
 * duyệt): phiên hạn chế MustChangePassword (dot-2865) trước đây chỉ
 * bị chặn ở dispatch /api/base + redirect trang; 31 route BFF dữ
 * liệu ngoài /api/base chỉ guard 401 nên phiên hạn chế gọi thẳng
 * vẫn đọc/ghi được. Nay helper mustChangeForbidden chặn 403
 * MUST_CHANGE_PASSWORD + no-store + applySessionCookie ngay sau
 * guard 401, trước validate/upstream, ở cả 31 route (hosp/notice
 * + thong-bao cả GET+POST). Exempt 10 route không dữ liệu nghiệp
 * vụ/đường thoát (xem EXEMPT kèm lý do). Audit liệt kê toàn bộ
 * src/app/api/**\/route.ts: route mới chưa phân loại -> test đỏ.
 * FAIL-on-base: helper chưa tồn tại, route dữ liệu trả 200/405/415
 * cho phiên có cờ thay vì 403. Mock upstream: không DB/login thật.
 */

const drugMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/baseapi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/baseapi')>();
  return { ...actual, getDrugFormulationUsageList: drugMock };
});

const sendNoticeMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/hosp-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/hosp-api')>();
  return { ...actual, sendNoticeToUser: sendNoticeMock };
});

const callBaseMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/base-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/base-api')>();
  return { ...actual, callBase: callBaseMock };
});

import { GET as authSession } from '@/app/api/auth/session/route';
import { POST as doiMatKhau } from '@/app/api/doi-mat-khau/route';
import { GET as drugFormulations } from '@/app/api/drug-formulations/route';
import { GET as health } from '@/app/api/health/route';
import {
  GET as hospNoticeGet,
  POST as hospNoticePost,
} from '@/app/api/hosp/notice/route';
import { GET as printBieuMau } from '@/app/api/print/bieu-mau/route';
import {
  GET as thongBaoGet,
  POST as thongBaoPost,
} from '@/app/api/thong-bao/route';
import { SESSION_COOKIE } from '@/lib/cookies';
import { mustChangeForbidden } from '@/lib/must-change-password';
import { createSession } from '@/lib/session';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const apiRoot = join(appRoot, 'src/app/api');

/** 31 route dữ liệu phải chặn phiên hạn chế (slice6 mục 2.1). */
const GUARDED = [
  'applications',
  'co-so',
  'connection-status',
  'danh-muc/bac-si-theo-chuc-vu',
  'danh-muc/chan-doan',
  'danh-muc/chuc-vu',
  'danh-muc/dan-toc',
  'danh-muc/khoa',
  'danh-muc/khu-benh',
  'danh-muc/khu-theo-khoa',
  'danh-muc/nhom-thu-phi',
  'danh-muc/quoc-tich',
  'danh-muc/thu-phi',
  'danh-muc/thu-phi/[sfxmCode]',
  'danh-muc/thuoc',
  'danh-muc/thuoc/[ypCode]',
  'danh-muc/vat-tu',
  'drug-formulations',
  'drug-usage',
  'hosp/notice',
  'hosp/suppliers',
  'menu',
  'nguoi-dung',
  'nguoi-dung/[account]',
  'noi-tru/benh-nhan',
  'print/bhyt-xml-mau',
  'print/bieu-mau',
  'thong-bao',
  'to-chuc/nhan-vien',
  'tu-dien',
  'visit-num',
] as const;

/** 10 route exempt kèm lý do (slice6 mục 2.2) — không dữ liệu/đường thoát. */
const EXEMPT: Record<string, string> = {
  'doi-mat-khau': 'đường tự đổi mật khẩu duy nhất, phải mở cho phiên hạn chế',
  'auth/logout': 'đường thoát, phải mở',
  health: 'liveness hằng số, không session/dữ liệu',
  base: 'đã guard theo action dot-2865 (chỉ mở tự đổi mật khẩu)',
  'auth/session': 'chỉ danh tính + cờ mustChange của chính phiên',
  'auth/login': 'tạo phiên; cờ đi theo operator, phiên mint ra vẫn hạn chế',
  'auth/sso-adopt': 'adopt phiên; cờ đi theo operator như login',
  'auth/return-sso-home': 'hủy phiên cổng này như logout, đường thoát',
  'auth/client-ip': 'anonymous đúng gốc, chỉ echo IP của caller',
  'legacy-redirect': 'không session/dữ liệu, chỉ map URL gốc',
};

const base = {
  userId: 'u-zzfake',
  userCode: 'ZZFAKE_MUSTCHANGE',
  userName: 'ZZFAKE must change',
  topOrganizeId: 'org-top',
  organizeId: 'org-sub',
};
const flagged = { ...base, mustChangePassword: true };

function reqWithSession(
  operator: Record<string, unknown> | null,
  url: string,
  init: { method?: string; body?: string; headers?: Record<string, string> } = {},
): NextRequest {
  const headers = new Headers(init.headers);
  if (operator) {
    const { id } = createSession(operator as never);
    headers.set('cookie', `${SESSION_COOKIE}=${id}`);
  }
  return new NextRequest(url, { method: init.method, body: init.body, headers });
}

beforeEach(() => {
  drugMock.mockReset();
  drugMock.mockResolvedValue([]);
  sendNoticeMock.mockReset();
  sendNoticeMock.mockResolvedValue(undefined);
  callBaseMock.mockReset();
  callBaseMock.mockResolvedValue({ result: { message: 'ok' } });
});

describe('dot-2878 helper mustChangeForbidden', () => {
  it('cờ bật -> 403 MUST_CHANGE_PASSWORD + no-store; không cờ/rác -> null', async () => {
    const req = new NextRequest('http://127.0.0.1:3533/api/menu');
    const res = mustChangeForbidden(req, {
      operator: flagged as never,
      adoptedCookieHeader: null,
    });
    expect(res).not.toBeNull();
    expect(res?.status).toBe(403);
    expect(res?.headers.get('cache-control')).toContain('no-store');
    const body = (await res?.json()) as Record<string, unknown>;
    expect(body.ok).toBe(false);
    expect(body.kind).toBe('MUST_CHANGE_PASSWORD');
    expect(body.mustChangePassword).toBe(true);
    expect(typeof body.error).toBe('string');
    expect((body.error as string).length).toBeGreaterThan(0);

    expect(
      mustChangeForbidden(req, {
        operator: base as never,
        adoptedCookieHeader: null,
      }),
    ).toBeNull();
    // Chỉ đúng boolean true mới là cờ (dot-2865): rác không khóa oan.
    expect(
      mustChangeForbidden(req, {
        operator: { ...base, mustChangePassword: 'true' } as never,
        adoptedCookieHeader: null,
      }),
    ).toBeNull();
  });

  it('phiên vừa adopt từ SSO vẫn nhận cookie BFF kèm 403 (vào được doi-mat-khau/logout)', () => {
    const req = new NextRequest('http://127.0.0.1:3533/api/menu');
    const res = mustChangeForbidden(req, {
      operator: flagged as never,
      adoptedCookieHeader: `${SESSION_COOKIE}=zzfake-adopted-id; Path=/; HttpOnly; Max-Age=1800`,
    });
    expect(res?.status).toBe(403);
    expect(res?.headers.get('set-cookie')).toContain(
      `${SESSION_COOKIE}=zzfake-adopted-id`,
    );
    expect(res?.headers.get('cache-control')).toContain('no-store');
  });
});

describe('dot-2878 route dữ liệu chặn phiên hạn chế trước validate/upstream', () => {
  it('đọc: drug-formulations cờ bật 403 upstream 0 lần; không cờ 200; không phiên 401', async () => {
    const blocked = await drugFormulations(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/drug-formulations'),
    );
    expect(blocked.status).toBe(403);
    expect(blocked.headers.get('cache-control')).toContain('no-store');
    const body = (await blocked.json()) as Record<string, unknown>;
    expect(body.kind).toBe('MUST_CHANGE_PASSWORD');
    expect(body.mustChangePassword).toBe(true);
    expect(drugMock).not.toHaveBeenCalled();

    const ok = await drugFormulations(
      reqWithSession(base, 'http://127.0.0.1:3533/api/drug-formulations'),
    );
    expect(ok.status).toBe(200);
    expect(drugMock).toHaveBeenCalledTimes(1);

    const anon = await drugFormulations(
      reqWithSession(null, 'http://127.0.0.1:3533/api/drug-formulations'),
    );
    expect(anon.status).toBe(401);
    expect(drugMock).toHaveBeenCalledTimes(1);
  });

  it('ghi: hosp/notice POST cờ bật 403 trước validate content-type, upstream 0; GET cờ bật 403 thay 405', async () => {
    const blocked = await hospNoticePost(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/hosp/notice', {
        method: 'POST',
        body: 'khong-phai-json',
        headers: { 'content-type': 'text/plain' },
      }),
    );
    expect(blocked.status).toBe(403);
    const body = (await blocked.json()) as Record<string, unknown>;
    expect(body.kind).toBe('MUST_CHANGE_PASSWORD');
    expect(sendNoticeMock).not.toHaveBeenCalled();

    const blockedGet = await hospNoticeGet(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/hosp/notice'),
    );
    expect(blockedGet.status).toBe(403);

    // Không cờ đi qua như cũ: GET 405, POST sai content-type 415.
    const okGet = await hospNoticeGet(
      reqWithSession(base, 'http://127.0.0.1:3533/api/hosp/notice'),
    );
    expect(okGet.status).toBe(405);
    const okPost = await hospNoticePost(
      reqWithSession(base, 'http://127.0.0.1:3533/api/hosp/notice', {
        method: 'POST',
        body: 'khong-phai-json',
        headers: { 'content-type': 'text/plain' },
      }),
    );
    expect(okPost.status).toBe(415);
    expect(sendNoticeMock).not.toHaveBeenCalled();
  });

  it('thong-bao GET+POST cờ bật đều 403; print cờ bật 403 trước validate form', async () => {
    const tbGet = await thongBaoGet(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/thong-bao'),
    );
    expect(tbGet.status).toBe(403);
    const tbPost = await thongBaoPost(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/thong-bao', {
        method: 'POST',
        body: 'x',
        headers: { 'content-type': 'text/plain' },
      }),
    );
    expect(tbPost.status).toBe(403);
    const tbBody = (await tbPost.json()) as Record<string, unknown>;
    expect(tbBody.kind).toBe('MUST_CHANGE_PASSWORD');

    const print = await printBieuMau(
      reqWithSession(
        flagged,
        'http://127.0.0.1:3533/api/print/bieu-mau?form=khong-ton-tai',
      ),
    );
    expect(print.status).toBe(403);
    const printOk = await printBieuMau(
      reqWithSession(
        base,
        'http://127.0.0.1:3533/api/print/bieu-mau?form=khong-ton-tai',
      ),
    );
    expect(printOk.status).toBe(400);
  });
});

describe('dot-2878 exempt vẫn mở cho phiên hạn chế', () => {
  it('health 200, auth/session báo cờ, doi-mat-khau validate 400 (không 403, upstream 0)', async () => {
    expect(health().status).toBe(200);

    const session = await authSession(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/auth/session'),
    );
    expect(session.status).toBe(200);
    const sessionBody = (await session.json()) as Record<string, unknown>;
    expect(sessionBody.mustChangePassword).toBe(true);

    const change = await doiMatKhau(
      reqWithSession(flagged, 'http://127.0.0.1:3533/api/doi-mat-khau', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      }),
    );
    expect(change.status).toBe(400);
    expect(callBaseMock).not.toHaveBeenCalled();
  });
});

describe('dot-2878 audit phân loại toàn bộ route (route mới chưa phân loại -> đỏ)', () => {
  function allRoutes(): string[] {
    return readdirSync(apiRoot, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name === 'route.ts')
      .map((e) =>
        relative(apiRoot, join(e.parentPath, e.name))
          .split(sep)
          .join('/')
          .replace(/\/route\.ts$/, ''),
      )
      .sort();
  }

  it('41 route = 31 guard + 10 exempt, không thừa/thiếu/chưa phân loại', () => {
    expect(GUARDED).toHaveLength(31);
    expect(Object.keys(EXEMPT)).toHaveLength(10);
    for (const reason of Object.values(EXEMPT)) {
      expect(reason.length).toBeGreaterThan(0);
    }
    const classified = [...GUARDED, ...Object.keys(EXEMPT)].sort();
    expect(new Set(classified).size).toBe(classified.length);
    expect(allRoutes()).toEqual(classified);
  });

  it('mỗi handler guard gọi mustChangeForbidden sau getOrAdoptSession', () => {
    for (const rel of GUARDED) {
      const src = readFileSync(join(apiRoot, rel, 'route.ts'), 'utf8');
      expect(src, rel).toContain(
        "import { mustChangeForbidden } from '@/lib/must-change-password';",
      );
      const handlers = src.split(/export async function (?:GET|POST|PUT|PATCH|DELETE)\b/).slice(1);
      expect(handlers.length, rel).toBeGreaterThan(0);
      for (const handler of handlers) {
        const adoptAt = handler.indexOf('await getOrAdoptSession(');
        const guardAt = handler.indexOf('mustChangeForbidden(');
        expect(adoptAt, rel).toBeGreaterThanOrEqual(0);
        expect(guardAt, rel).toBeGreaterThan(adoptAt);
        // Chặn trước mọi đọc body/query validate trong handler.
        const bodyAt = handler.search(/await req\.(?:json|text)\(|searchParams/);
        if (bodyAt >= 0) expect(guardAt, rel).toBeLessThan(bodyAt);
      }
    }
  });

  it('exempt không gọi helper; base vẫn guard theo action ở base-bff (dot-2865)', () => {
    for (const rel of Object.keys(EXEMPT)) {
      const src = readFileSync(join(apiRoot, rel, 'route.ts'), 'utf8');
      expect(src, rel).not.toContain('mustChangeForbidden(');
    }
    const dispatch = readFileSync(
      join(appRoot, 'src/lib/base-bff.ts'),
      'utf8',
    );
    expect(dispatch).toContain('operatorMustChangePassword(operator)');
    expect(dispatch).toContain('MUST_CHANGE_PASSWORD_KIND');
  });
});
