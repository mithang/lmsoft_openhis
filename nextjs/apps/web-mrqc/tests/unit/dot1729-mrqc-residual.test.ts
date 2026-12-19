import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasUnexpectedBody } from '@/lib/request-body';

/**
 * dot-1729 MRQC residual (stacked dot-1723; verify dot-1715 +
 * dot-1723 PASS tĩnh, không fix-forward): mặt còn lại dot-1715/1723
 * ghi rõ chưa sửa — GET kèm body lạ vẫn bị bỏ qua. Cả 27 GET BFF đã
 * có query guard (dot-1681/1688) nhưng không route nào đọc body, nên
 * GET kèm {"brbz":"2"}/{"keyword":...}/{"organizeId":...}/
 * {"id":<khác query>} vẫn trả dữ liệu phiên như đã lọc/chọn theo
 * body. Nay body không rỗng là 400 sau 401 phiên + query guard,
 * trước mọi gọi gốc; client thật fetch GET không body (fetch cấm
 * body ở GET/HEAD) nên request sạch giữ nguyên. Không đụng health
 * (monitoring), sso-adopt (auth redirect), drug-usage (dot-1629),
 * Sfzh/HealthCardNo, ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

const GET_ROUTES = [
  'app/api/auth/session/route.ts',
  'app/api/connection-status/route.ts',
  'app/api/drug-formulations/route.ts',
  'app/api/menu/route.ts',
  'app/api/nguoi-dung/[account]/route.ts',
  'app/api/nguoi-dung/route.ts',
  'app/api/qc/bac-si/route.ts',
  'app/api/qc/benh-nhan-trung-tam/route.ts',
  'app/api/qc/cai-dat/route.ts',
  'app/api/qc/can-lam-sang/route.ts',
  'app/api/qc/cay-benh-an/route.ts',
  'app/api/qc/cay-loai-mau/route.ts',
  'app/api/qc/cay-loai-mau-benh-an/route.ts',
  'app/api/qc/cham-diem/route.ts',
  'app/api/qc/chan-doan/route.ts',
  'app/api/qc/don-xin/route.ts',
  'app/api/qc/hang-muc/route.ts',
  'app/api/qc/loai-benh-an/route.ts',
  'app/api/qc/mau-benh-an/route.ts',
  'app/api/qc/nhan-vien/route.ts',
  'app/api/qc/nhom-drg/route.ts',
  'app/api/qc/patients/route.ts',
  'app/api/qc/thong-bao/cho-xu-ly/route.ts',
  'app/api/qc/thong-bao/chua-doc/route.ts',
  'app/api/qc/thong-bao/da-gui/route.ts',
  'app/api/qc/thong-bao/nhom/route.ts',
  'app/api/qc/y-lenh/route.ts',
];

describe('dot-1729: GET MRQC chặn body lạ', () => {
  it('cả 27 GET có đúng 1 guard, sau 401 + query guard, trong GET', () => {
    expect(GET_ROUTES.length).toBe(27);
    for (const p of GET_ROUTES) {
      const route = read(p);
      // dot-1738: hang-muc thêm guard DELETE nên tổng 2, còn lại 1 (GET).
      expect(route.split('if (await hasUnexpectedBody(req))').length - 1, p).toBe(
        p === 'app/api/qc/hang-muc/route.ts' ? 2 : 1,
      );
      expect(route, p).toContain("import { hasUnexpectedBody } from '@/lib/request-body';");
      const guard = route.indexOf('if (await hasUnexpectedBody(req))');
      // 401 phiên (hoặc usersUnauthorized ở nguoi-dung) vẫn đứng trước.
      const unauth = Math.max(route.indexOf('{ status: 401 }'), route.indexOf('usersUnauthorized()'));
      expect(unauth, p).toBeGreaterThan(-1);
      expect(unauth, p).toBeLessThan(guard);
      expect(route.indexOf('hasInvalidQueryParams('), p).toBeLessThan(guard);
      // Route trộn GET/POST(/DELETE): guard nằm ở GET, không kéo sang ghi.
      const post = route.indexOf('export async function POST');
      if (post !== -1) expect(guard, p).toBeLessThan(post);
      expect(route.slice(guard, guard + 220), p).toContain('{ status: 400 }');
    }
    // health/sso-adopt/drug-usage cố ý không bị kéo vào.
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('hasUnexpectedBody');
    }
  });

  it('hành vi helper thật: rỗng qua, mọi body không rỗng/lỗi đọc chặn', async () => {
    const req = (body: string) => ({ text: async () => body });
    await expect(hasUnexpectedBody(req(''))).resolves.toBe(false);
    await expect(hasUnexpectedBody(req('{"brbz":"2"}'))).resolves.toBe(true);
    await expect(hasUnexpectedBody(req('{"organizeId":"x"}'))).resolves.toBe(true);
    await expect(hasUnexpectedBody(req(' '))).resolves.toBe(true);
    await expect(
      hasUnexpectedBody({
        text: async () => {
          throw new Error('body hỏng');
        },
      }),
    ).resolves.toBe(true);
  });
});
