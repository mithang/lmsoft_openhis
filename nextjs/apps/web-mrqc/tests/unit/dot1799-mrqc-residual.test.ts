import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodeAccountParam } from '@/lib/account-param';

/**
 * dot-1799 MRQC residual (stacked dot-1791 tip 0863b5e29; base V2.2
 * 544f734ca; verify dot-1791 PASS tĩnh không fix-forward): chi tiết
 * người dùng [account] còn hai mặt chưa đóng — (1) trang + BFF gọi
 * thẳng decodeURIComponent nên segment chứa '%' trần ("100%" sau một
 * lớp giải mã của router, "%E0%A4%A" từ segment mã hóa hai lớp) ném
 * URIError không ai bắt thành 500 thay vì 400/404; (2) BFF chỉ lấy
 * 10 dòng đầu keyword=account rồi khớp exact nên tài khoản thật 404
 * giả khi hơn 10 dòng chứa chuỗi đó sắp xếp trước nó. Nay
 * decodeAccountParam giữ nguyên segment thô khi giải mã lỗi và BFF
 * quét trang 100 tới khớp exact/hết total, trần quét 1000 dòng.
 * Không đụng health/sso-adopt/drug-usage, Sfzh/HealthCardNo,
 * ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

describe('dot-1799: [account] decode lỗi không vỡ 500, exact không 404 giả', () => {
  it('helper giữ nguyên segment thô khi URI malformed, hợp lệ giải mã như cũ', () => {
    expect(decodeAccountParam('000000')).toBe('000000');
    expect(decodeAccountParam('a%20b')).toBe('a b');
    expect(decodeAccountParam('caf%C3%A9')).toBe('café');
    // Trước sửa cả ba ném URIError: URI malformed.
    expect(decodeAccountParam('100%')).toBe('100%');
    expect(decodeAccountParam('%E0%A4%A')).toBe('%E0%A4%A');
    expect(decodeAccountParam('%')).toBe('%');
    expect(decodeAccountParam('')).toBe('');
  });

  it('trang + BFF dùng helper chung, không còn decodeURIComponent thẳng', () => {
    const page = read('app/nguoi-dung/[account]/page.tsx');
    const route = read('app/api/nguoi-dung/[account]/route.ts');
    expect(page).toContain("import { decodeAccountParam } from '@/lib/account-param';");
    expect(page).toContain('const decoded = decodeAccountParam(account);');
    expect(page).not.toContain('decodeURIComponent(');
    expect(route).toContain("import { decodeAccountParam } from '@/lib/account-param';");
    expect(route).toContain(
      "const account = decodeAccountParam((await params).account ?? '').trim();",
    );
    expect(route).not.toContain('decodeURIComponent(');
    const lib = read('lib/account-param.ts');
    expect(lib).toContain('return decodeURIComponent(value);');
    expect(lib).toContain('return value;');
  });

  it('BFF quét trang 100 tới khớp exact/hết total, trần 1000, guard giữ thứ tự', () => {
    const route = read('app/api/nguoi-dung/[account]/route.ts');
    expect(route).not.toContain('limit: 10,');
    expect(route).toContain('while (!row && scanned < 1000) {');
    expect(route).toContain('offset: scanned,');
    expect(route).toContain('limit: 100,');
    expect(route).toContain('keyword: account,');
    expect(route).toContain('scanned += page.rows.length;');
    expect(route).toContain('if (page.rows.length === 0 || scanned >= page.total) break;');
    // dot-1940: khớp exact nay qua findUserByAccount trim hai phía
    // (account dòng đệm char trước đây 404 giả) — khóa chặt hơn, quét
    // trang/trần/wording ở trên giữ nguyên.
    expect(route).toContain('row = findUserByAccount(page.rows, account);');
    expect(route).not.toContain('r.account.toLowerCase() === account.toLowerCase()');
    // 401 + query guard + body guard vẫn trước decode/gọi gốc; wording giữ nguyên.
    expect(route.indexOf('usersUnauthorized()')).toBeLessThan(
      route.indexOf('decodeAccountParam((await params)'),
    );
    expect(route.indexOf('await hasUnexpectedBody(req)')).toBeLessThan(
      route.indexOf('decodeAccountParam((await params)'),
    );
    expect(route).toContain("error: 'Thiếu mã tài khoản', kind: 'VALIDATION'");
    expect(route).toContain("error: 'Không tìm thấy người dùng', kind: 'NOT_FOUND'");
  });
});
