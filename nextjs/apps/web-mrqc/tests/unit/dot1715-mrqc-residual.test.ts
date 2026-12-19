import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasJsonContentType } from '@/lib/content-type';

/**
 * dot-1715 MRQC residual (stacked dot-1709, verify dot-1709 PASS tĩnh,
 * không fix-forward): 7 route POST body JSON trước đây chỉ req.json()
 * — Content-Type không được kiểm, body JSON kèm text/plain (simple
 * request, không preflight CORS) vẫn parse và ghi thật (phê duyệt/
 * cài đặt/chấm điểm/hạng mục/gửi tin/login) ở ngữ cảnh same-site
 * khác origin/port mà cookie SameSite=Lax vẫn gửi kèm. Nay media
 * type phải đúng application/json, còn lại 415 trước parse/ghi
 * (401 phiên + query guard vẫn trước). Client thật cả 7 route fetch
 * 'Content-Type': 'application/json' nên không bị chặn; payload hợp
 * lệ giữ nguyên. Không đụng health/sso-adopt/drug-usage/logout
 * (không body), Sfzh/ManageBrowse wording/yzlx, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

const JSON_POST_ROUTES = [
  'app/api/auth/login/route.ts',
  'app/api/qc/cai-dat/route.ts',
  'app/api/qc/cham-diem/route.ts',
  'app/api/qc/don-xin/phe-duyet/route.ts',
  'app/api/qc/hang-muc/route.ts',
  'app/api/qc/tin-nhan/gui/route.ts',
  'app/api/sso-admin/route.ts',
];

const JSON_CLIENTS = [
  'components/LoginForm.tsx',
  'components/SysConfigClient.tsx',
  'components/ChamDiemClient.tsx',
  'components/DonXinClient.tsx',
  'components/HangMucClient.tsx',
  'components/TinNhanClient.tsx',
  'components/SsoAdminGrids.tsx',
];

describe('dot-1715: POST JSON MRQC đòi Content-Type application/json', () => {
  it('cả 7 route có đúng 1 guard, sau query guard, trước parseJsonBody(req) (dot-1744 thay req.json())', () => {
    for (const p of JSON_POST_ROUTES) {
      const route = read(p);
      expect(route.split('if (!hasJsonContentType(req))').length - 1).toBe(1);
      expect(route).toContain("import { hasJsonContentType } from '@/lib/content-type';");
      expect(route.indexOf('hasInvalidQueryParams(req.nextUrl.searchParams, [])')).toBeLessThan(
        route.indexOf('if (!hasJsonContentType(req))'),
      );
      expect(route.indexOf('if (!hasJsonContentType(req))')).toBeLessThan(
        route.indexOf('parseJsonBody(req)'),
      );
      expect(route).toContain("{ status: 415 }");
    }
    // health giữ nguyên không guard; logout đã được dot-1723 kéo vào
    // cùng guard (POST không body vẫn simple request) — khóa ở test đó.
    expect(read('app/api/health/route.ts')).not.toContain('hasJsonContentType');
  });

  it('client thật cả 7 route gửi application/json', () => {
    for (const p of JSON_CLIENTS) {
      expect(read(p)).toContain("headers: { 'Content-Type': 'application/json' }");
    }
  });

  it('hành vi helper: json/charset/hoa-thường qua, text/plain/form/thiếu/gần giống chặn', () => {
    const req = (ct?: string) => ({
      headers: new Headers(ct === undefined ? {} : { 'content-type': ct }),
    });
    expect(hasJsonContentType(req('application/json'))).toBe(true);
    expect(hasJsonContentType(req('application/json; charset=utf-8'))).toBe(true);
    expect(hasJsonContentType(req('Application/JSON'))).toBe(true);
    expect(hasJsonContentType(req('text/plain;charset=UTF-8'))).toBe(false);
    expect(hasJsonContentType(req('application/x-www-form-urlencoded'))).toBe(false);
    expect(hasJsonContentType(req('application/jsonx'))).toBe(false);
    expect(hasJsonContentType(req('text/json'))).toBe(false);
    expect(hasJsonContentType(req())).toBe(false);
  });
});
