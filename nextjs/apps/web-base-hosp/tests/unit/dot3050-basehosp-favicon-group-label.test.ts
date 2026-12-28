import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { buildDynamicMenu, displayMenuLabel } from '@/lib/dynamic-menu';
import { middleware } from '@/middleware';

/**
 * dot-3050 (quy trình 6 bước; defect web-check live trên trang chủ):
 * (1) Khách chưa đăng nhập bị middleware rewrite /icon.svg +
 * /manifest.webmanifest về thân /login 200 text/html (asset public
 * dot-3039 nhưng isExemptPath chưa có), /favicon.ico 404 cả khách lẫn
 * đã đăng nhập (matcher loại trừ nhưng không có file).
 * Senior tự approve: allowlist đúng 3 asset public exact-match
 * (/icon.svg, /manifest.webmanifest, /favicon.ico — biểu tượng chung
 * Viet HIS dot-3039, không bịa logo bệnh viện). KHÔNG mở trang trong:
 * /gioi-thieu là trang quản trị requireOperator()+Shell, /forbidden là
 * bề mặt 403 sau đăng nhập (dot-2535 ghi rõ thiếu session vẫn rewrite
 * /login) — khách vẫn về /login, có cookie SSO vẫn sso-adopt, BFF
 * khách vẫn 401. Exempt exact-match trong middleware (không thêm
 * matcher prefix) để biến thể slash được canonical hoá và biến thể
 * prefix/case lạ vẫn fail-closed về /login thay vì lọt qua matcher.
 * (2) Nhóm "NHA THUOC THUOC BAO TRI" không dấu trên trang chủ: nhãn
 * gốc DB Sys_Module Id='1111' Name='Nha thuoc Thuoc Bao tri'
 * (scripts/db-translate/upd_NewtouchHIS_Base.Sys_Module.Name.sql:5,
 * bản dịch không dấu của nhóm nhà thuốc/thuốc/bảo trì). Mapping hiển
 * thị giữ nguyên 3 cụm ngữ nghĩa gốc, chỉ thêm dấu + gạch nối phân
 * tách: "Nhà thuốc - Thuốc - Bảo trì" — không rút gọn/đổi nghĩa,
 * không UPDATE DB, id/href giữ nguyên (quy tắc dot-3040).
 */
const ORIGIN = 'http://127.0.0.1:3533';
const appRoot = join(__dirname, '..', '..');

function req(
  path: string,
  init: { method?: string; cookie?: string; headers?: Record<string, string> } = {},
) {
  return new NextRequest(`${ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      host: '127.0.0.1:3533',
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
}

const session = `${SESSION_COOKIE}=sess-1`;
const sso = `${SSO_COOKIE}=sso-1`;

function rewriteTarget(res: ReturnType<typeof middleware>): string | null {
  return res.headers.get('x-middleware-rewrite');
}

describe('dot-3050 asset public cho khách (không rewrite về /login)', () => {
  it.each(['/icon.svg', '/manifest.webmanifest', '/favicon.ico'])(
    'khách GET %s: qua thẳng (next), không rewrite/redirect',
    (path) => {
      const res = middleware(req(path));
      expect(rewriteTarget(res)).toBeNull();
      expect(res.headers.get('location')).toBeNull();
      expect(res.status).toBe(200);
    },
  );

  it.each(['/icon.svg', '/manifest.webmanifest', '/favicon.ico'])(
    'đã đăng nhập GET %s: qua thẳng như khách',
    (path) => {
      const res = middleware(req(path, { cookie: session }));
      expect(rewriteTarget(res)).toBeNull();
      expect(res.status).toBe(200);
    },
  );

  it('asset public có file thật: icon.svg + manifest + favicon.ico (ICO hợp lệ)', () => {
    expect(existsSync(join(appRoot, 'public/icon.svg'))).toBe(true);
    expect(existsSync(join(appRoot, 'public/manifest.webmanifest'))).toBe(true);
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    // Magic ICO: reserved 0x0000, type 0x0001, count >= 1.
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBeGreaterThanOrEqual(1);
    expect(ico.length).toBeGreaterThan(100);
  });

  it('biến thể slash của asset: canonical hoá qua slash handler, không về /login', () => {
    const res = middleware(req('/icon.svg/'));
    expect(rewriteTarget(res)).toContain('/api/legacy-redirect');
    expect(
      res.headers.get('x-middleware-request-x-legacy-slash-target'),
    ).toBe('/icon.svg');
  });

  it.each(['/ICON.SVG', '/icon.svg.evil', '/manifest.webmanifest.bak', '/favicon.ico.evil'])(
    'biến thể lạ %s của khách: fail-closed redirect /login qua handler (dot-3054, không mở prefix)',
    (path) => {
      const res = middleware(req(path));
      expect(rewriteTarget(res)).toContain('/api/legacy-redirect');
      expect(
        res.headers.get('x-middleware-request-x-guest-login-next'),
      ).toBe(path);
    },
  );
});

describe('dot-3050 không mở trang trong, BFF khách vẫn 401', () => {
  it.each(['/gioi-thieu', '/forbidden', '/', '/to-chuc'])(
    'khách GET %s: handler 307 /login?next (dot-3054 pilot 95, không mở trang trong)',
    (path) => {
      const res = middleware(req(path));
      expect(rewriteTarget(res)).toContain('/api/legacy-redirect');
      expect(
        res.headers.get('x-middleware-request-x-guest-login-next'),
      ).toBe(path);
      expect(res.headers.get('location')).toBeNull();
    },
  );

  it.each(['/gioi-thieu', '/forbidden'])(
    'khách có cookie SSO GET %s: sso-adopt (không mở thẳng)',
    (path) => {
      const res = middleware(req(path, { cookie: sso }));
      expect(rewriteTarget(res)).toContain('/api/auth/sso-adopt');
    },
  );

  it.each(['/gioi-thieu', '/forbidden'])(
    'đã đăng nhập GET %s: qua thẳng',
    (path) => {
      const res = middleware(req(path, { cookie: session }));
      expect(rewriteTarget(res)).toBeNull();
      expect(res.status).toBe(200);
    },
  );

  it('khách GET BFF /api/menu: 401 JSON, không rewrite login', async () => {
    const res = middleware(req('/api/menu'));
    expect(res.status).toBe(401);
    expect(rewriteTarget(res)).toBeNull();
    await expect(res.json()).resolves.toMatchObject({ ok: false });
  });

  it('khách POST BFF cùng nguồn: vẫn 401 (allowlist asset không mở BFF)', () => {
    const res = middleware(
      req('/api/base', {
        method: 'POST',
        headers: { origin: ORIGIN },
      }),
    );
    expect(res.status).toBe(401);
    expect(rewriteTarget(res)).toBeNull();
  });
});

describe('dot-3050 nhãn nhóm nhà thuốc có dấu (Sys_Module 1111)', () => {
  it('mọi biến thể case/spacing của nhãn gốc DB đều có dấu đầy đủ', () => {
    for (const raw of [
      'Nha thuoc Thuoc Bao tri',
      'NHA THUOC THUOC BAO TRI',
      '  Nha   thuoc Thuoc Bao tri ',
    ]) {
      expect(displayMenuLabel(raw)).toBe('Nhà thuốc - Thuốc - Bảo trì');
    }
  });

  it('nhóm trong cây menu động hiện nhãn có dấu, id/href giữ nguyên', () => {
    const state = buildDynamicMenu([
      {
        id: '1111',
        parentId: null,
        name: 'Nha thuoc Thuoc Bao tri',
        urlAddress: null,
        ChildNodes: [
          {
            id: 'leaf-thuoc',
            parentId: '1111',
            name: 'Danh muc thuoc',
            urlAddress: '/du-lieu-co-ban/danh-muc-thuoc',
            ChildNodes: [],
          },
        ],
      },
    ]);
    expect(state.kind).toBe('authorized');
    expect(state.items[0].id).toBe('1111');
    expect(state.items[0].href).toBeNull();
    expect(state.items[0].label).toBe('Nhà thuốc - Thuốc - Bảo trì');
    expect(state.items[0].children[0].label).toBe('Danh mục thuốc');
  });
});
