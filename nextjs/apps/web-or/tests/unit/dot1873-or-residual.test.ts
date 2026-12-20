import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1873 OR residual (stacked dot-1867 0756ed5a6, base V2.2
 * 544f734ca; dot-1867-verify-report PASS, không fix-forward bắt buộc).
 * - Parity BFF nhận endpoint nguyên văn: endpoint đệm khoảng trắng qua
 *   min(1) rồi khớp allowlist exact -> 403 oan dù endpoint thật trong
 *   danh sách; endpoint toàn khoảng trắng cũng 403 thay vì 400 tham số.
 *   Bản sao sót trim username login BFF dot-1867. Trim tại BFF, trắng
 *   = thiếu (400 như schema fail); params/allowlist nguyên.
 * - Chi tiết người dùng giải mã account hai lần (page + BFF): params
 *   Next đã được framework giải mã một lần (link encode một lần) nên
 *   giải mã thêm làm hỏng account chứa chuỗi %XX (tra sai người) và
 *   ném URIError với % trần (500 thay vì 404); page còn sót trim của
 *   BFF nên tiêu đề/fetch đệm khoảng trắng. Chỉ trim, giữ nguyên %XX.
 * Không chạm users.ts/or-api.ts/baseapi.ts/allowlist, Shell/HO71/
 * backend, Lưu mẫu phí/BedCode write, svcOrganizeId fallback,
 * foldText trùng; không probe GetNewFieldUniqueValueDB.
 * Payload/key/endpoint nguyên.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1873 OR residual', () => {
  it('parity BFF trim endpoint, trắng = 400, params nguyên văn', () => {
    const route = read('src/app/api/or/parity/route.ts');
    expect(route).toContain('const endpoint = parsed.data.endpoint.trim();');
    expect(route).toContain('if (!endpoint) {');
    expect(route).toContain('if (!findParityEndpoint(endpoint)) {');
    expect(route).not.toContain('const { endpoint, params } = parsed.data;');
    // Schema + thông điệp cũ nguyên; params không bị trim/đổi key.
    expect(route).toContain('endpoint: z.string().min(1),');
    expect(route).toContain("'Tham số không hợp lệ'");
    expect(route).toContain("'Không thuộc danh sách'");
    expect(route).not.toContain('params.trim');

    // Mô phỏng: đệm -> endpoint thật khớp allowlist exact; trắng -> rỗng.
    const norm = (v: string) => v.trim();
    expect(norm('  /api/Common/GetRoomlist ')).toBe('/api/Common/GetRoomlist');
    expect(norm('/api/Common/GetRoomlist')).toBe('/api/Common/GetRoomlist');
    expect(norm('   ')).toBe('');
    // Khoảng trắng giữa endpoint không bị đụng (vẫn 403 như cũ).
    expect(norm('/api/Common /GetRoomlist')).toBe('/api/Common /GetRoomlist');
  });

  it('account chi tiết chỉ trim, không giải mã hai lần', () => {
    const page = read('src/app/nguoi-dung/[account]/page.tsx');
    expect(page).toContain('const decoded = account.trim();');
    expect(page).not.toContain('decodeURIComponent(');

    const route = read('src/app/api/nguoi-dung/[account]/route.ts');
    expect(route).toContain("const account = ((await params).account ?? '').trim();");
    expect(route).not.toContain('decodeURIComponent(');
    // Trắng vẫn 400 + khớp account trim cũ nguyên.
    expect(route).toContain("'Thiếu mã tài khoản'");
    expect(route).toContain(
      'r.account.trim().toLowerCase() === account.toLowerCase()',
    );

    // Mô phỏng biểu thức mới: đệm -> sạch; %XX/% trần giữ nguyên văn
    // (không hỏng thành a/b, không ném URIError như giải mã lần hai).
    const norm = (v: string | undefined) => (v ?? '').trim();
    expect(norm(' NV01 ')).toBe('NV01');
    expect(norm('a%2Fb')).toBe('a%2Fb');
    expect(norm('100%')).toBe('100%');
    expect(norm('   ')).toBe('');
    expect(norm(undefined)).toBe('');
  });
});
