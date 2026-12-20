import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasInvalidQueryParams } from '@/lib/query-param';

/**
 * dot-1688 MRQC residual (stacked dot-1681, verify PASS tĩnh):
 * A. Route không nhận query (13 GET + 6 POST) trước đây bỏ qua khóa
 *    lạ im lặng: GET ?organizeId=... trả dữ liệu tổ chức của phiên
 *    như đã lọc, POST phe-duyet?dryRun=1 vẫn phê duyệt thật. Nay
 *    allowlist rỗng, 401 giữ trước 400; client thật không gửi query
 *    (fetch/apiPath fields=[] đã đối chiếu). Không đụng health
 *    (monitoring), login/logout/sso-adopt (luồng auth), drug-usage
 *    (quyết định dot-1629).
 * B. cham-diem POST entity trùng Code / Zyh,BlmbId lệch zyh,bllx cấp
 *    ngoài — đích ghi hai nghĩa; client thật Zyh=zyh, BlmbId=bllx.
 * C. hang-muc insert kèm Id — tạo mới hay ghi đè mơ hồ; client thật
 *    suy czlx từ Id nên insert luôn Id=null.
 * Không đổi Sfzh policy, mặc định yzlx cq, ManageBrowse wording.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1688 A: route không param chặn query lạ', () => {
  const routes = [
    'app/api/qc/bac-si/route.ts',
    'app/api/qc/cay-loai-mau-benh-an/route.ts',
    'app/api/qc/cay-loai-mau/route.ts',
    'app/api/qc/loai-benh-an/route.ts',
    'app/api/qc/mau-benh-an/route.ts',
    'app/api/qc/thong-bao/cho-xu-ly/route.ts',
    'app/api/qc/thong-bao/chua-doc/route.ts',
    'app/api/qc/thong-bao/nhom/route.ts',
    'app/api/drug-formulations/route.ts',
    'app/api/menu/route.ts',
    'app/api/connection-status/route.ts',
    'app/api/auth/session/route.ts',
    'app/api/nguoi-dung/[account]/route.ts',
    'app/api/qc/cai-dat/route.ts',
    'app/api/qc/cham-diem/route.ts',
    'app/api/qc/hang-muc/route.ts',
    'app/api/qc/don-xin/phe-duyet/route.ts',
    'app/api/qc/tin-nhan/gui/route.ts',
    'app/api/sso-admin/route.ts',
  ];

  it('mỗi route khóa allowlist rỗng đúng một lần', () => {
    for (const path of routes) {
      const src = read(path);
      expect(src.split('hasInvalidQueryParams(req.nextUrl.searchParams, [])').length - 1, path).toBe(1);
    }
    // health/sso-adopt/drug-usage cố ý không đụng (login/logout đã
    // được dot-1703 chặn query lạ, xem test dot1703).
    for (const path of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(path), path).not.toContain('hasInvalidQueryParams(req.nextUrl.searchParams, [])');
    }
  });

  it('hành vi thật: vắng query qua, mọi khóa lạ chặn', () => {
    expect(hasInvalidQueryParams(new URLSearchParams(''), [])).toBe(false);
    expect(hasInvalidQueryParams(new URLSearchParams('organizeId=x'), [])).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('dryRun=1'), [])).toBe(true);
    expect(hasInvalidQueryParams(new URLSearchParams('keyword=a'), [])).toBe(true);
  });
});

describe('dot-1688 B/C: đích ghi không hai nghĩa', () => {
  it('cham-diem entity duy nhất Code, Zyh/BlmbId khớp cấp ngoài', () => {
    const route = read('app/api/qc/cham-diem/route.ts');
    expect(route).toContain('new Set(body.entity.map((e) => e.Code)).size === body.entity.length');
    expect(route).toContain('(!e.Zyh?.trim() || e.Zyh === body.zyh)');
    expect(route).toContain('(!e.BlmbId?.trim() || e.BlmbId === body.bllx)');
    const ok = (entity: { Code: string; Zyh?: string; BlmbId?: string }[], zyh: string, bllx: string) =>
      new Set(entity.map((e) => e.Code)).size === entity.length &&
      entity.every((e) => (!e.Zyh?.trim() || e.Zyh === zyh) && (!e.BlmbId?.trim() || e.BlmbId === bllx));
    expect(ok([{ Code: 'A', Zyh: '01000', BlmbId: 'MB1' }, { Code: 'B' }], '01000', 'MB1')).toBe(true);
    expect(ok([{ Code: 'A' }, { Code: 'A' }], '01000', 'MB1')).toBe(false);
    expect(ok([{ Code: 'A', Zyh: '99999' }], '01000', 'MB1')).toBe(false);
    expect(ok([{ Code: 'A', BlmbId: 'MB2' }], '01000', 'MB1')).toBe(false);
  });

  it('hang-muc insert không kèm Id', () => {
    const route = read('app/api/qc/hang-muc/route.ts');
    expect(route).toContain(
      ".refine((item) => item.czlx !== 'insert' || item.Id === null || item.Id === undefined)", // dot-1804 thêm refine trần miền gốc sau đó, bỏ ';' cuối stale (dot-1993)
    );
  });
});
