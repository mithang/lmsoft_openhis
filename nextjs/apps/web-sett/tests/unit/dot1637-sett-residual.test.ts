import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { encodeRedirectLocation, resolveSafeNextPath } from '@/lib/safe-next';
import { addDaysStr, todayStr } from '@/lib/booking-esb';
import { formatHospTimestamp } from '@/lib/hosp-api';
import { formatManageTimestamp } from '@/lib/manage-api';

/**
 * dot-1637 Sett residual (stacked dot-1633 e174526f6, base V2.2 544f734ca):
 * 0) BẮT BUỘC (verify dot-1633 FAIL): encodeURI trong sso-adopt mã hóa
 *    cả '%' -> %25: a%20b thành a%2520b, loginLocation next=%2Fca-truc
 *    thành %252Fca-truc mất deep-link; assertion test dot-1633 sai.
 *    Nay chỉ mã hóa ký tự ngoài ASCII, giữ %XX/loginLocation nguyên vẹn.
 * 1) AdminOpsDashboard envelope ok + data:null crash (v).list/.total,
 *    load() kẹt loading.
 * 2) SettParityPanel rowAction dòng thiếu khóa vẫn confirm + gửi param
 *    undefined/object xuống action xóa/hủy.
 * 3) settapi envelope code Infinity (1e999)/lẻ qua z.number() thành
 *    SettApiError code Infinity -> route JSON code:null.
 * 4) App/user/service token toàn khoảng trắng qua min(1) rồi cache/gửi
 *    Bearer trắng (admin-ops/manage-api/user-token); service-token
 *    cache/inflight không theo org+tài khoản nên token org A dùng cho B.
 * 5) todayStr/addDaysStr/formatManageTimestamp/formatHospTimestamp
 *    Date invalid/ngày không tồn tại/days Infinity thành NaN/lăn tháng.
 * 6) Chi tiết người dùng limit 10 + keyword Contains(Account|Name) gốc
 *    làm account thật rơi khỏi trang đầu -> 404 giả.
 * Không đổi payload ghi/tiền (rowAction khóa thật giữ nguyên giá trị/kiểu).
 * Residual chỉ ghi, không tự quyết: schema allowlist, manual selector
 * existence/readonly, formatCellValue package (xem dot-1637-report.md).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1637 sso-adopt Location chỉ encode ngoài ASCII (fix dot-1633 FAIL)', () => {
  it('tiếng Việt hết ByteString throw, %XX + loginLocation nguyên vẹn', () => {
    expect(() => new Headers({ Location: '/tổng-quan' })).toThrow();
    const h = new Headers({ Location: encodeRedirectLocation('/tổng-quan?x=1#muc') });
    expect(h.get('location')).toBe('/t%E1%BB%95ng-quan?x=1#muc');
    // Chứng minh lỗi cũ: encodeURI mã hóa hai lần %XX sẵn có.
    expect(encodeURI('/nguoi-dung/a%20b')).toBe('/nguoi-dung/a%2520b');
    expect(encodeRedirectLocation('/nguoi-dung/a%20b')).toBe('/nguoi-dung/a%20b');
    const loginLocation = `/login?next=${encodeURIComponent('/ca-truc')}`;
    expect(encodeRedirectLocation(loginLocation)).toBe('/login?next=%2Fca-truc');
    expect(
      resolveSafeNextPath(new URLSearchParams(loginLocation.split('?')[1]).get('next')),
    ).toBe('/ca-truc');
    // Emoji theo code point + surrogate đơn lẻ không ném URIError.
    expect(encodeRedirectLocation('/x/😀')).toBe('/x/%F0%9F%98%80');
    expect(() => new Headers({ Location: encodeRedirectLocation('/x/\ud800') })).not.toThrow();
    const route = src('src/app/api/auth/sso-adopt/route.ts');
    expect(route).toContain('Location: encodeRedirectLocation(location)');
    expect(route).not.toContain('encodeURI(location)');
  });
});

describe('dot-1637 AdminOps data-null + rowAction thiếu khóa', () => {
  it('AdminOps chỉ đọc list/total từ object thường', () => {
    const page = src('src/components/AdminOpsDashboard.tsx');
    expect(page).toContain('Array.isArray(obj?.list)');
    expect(page).toContain("typeof obj?.total === 'number'");
    expect(page).not.toContain('(v as { list?: unknown }).list');
    expect(page).not.toContain('(v as { total?: unknown }).total');
    // Chứng minh lỗi cũ thật.
    const v: unknown = null;
    expect(() => (v as { list?: unknown }).list).toThrow(TypeError);
  });

  it('rowAction chặn khóa hỏng trước confirm, khóa thật giữ nguyên', () => {
    const panel = src('src/components/SettParityPanel.tsx');
    const guard = panel.indexOf('Dòng đã chọn thiếu khóa, không thực hiện thao tác');
    const confirm = panel.indexOf('window.confirm(section.rowAction.confirm)');
    expect(guard).toBeGreaterThan(-1);
    expect(confirm).toBeGreaterThan(guard);
    expect(panel).toContain('[section.rowAction.paramKey]: keyValue');
    expect(panel).not.toContain('[section.rowAction.paramKey]: row[section.rowAction.rowKey]');
  });
});

describe('dot-1637 settapi code nguyên + token trim/cache theo org', () => {
  it('code envelope chỉ số nguyên, Infinity JSON không thành code:null', () => {
    expect(src('src/lib/settapi.ts')).toContain('code: z.number().int()');
    expect(JSON.parse('{"code":1e999}').code).toBe(Infinity);
    expect(JSON.stringify({ code: Infinity })).toBe('{"code":null}');
  });

  it('token trim + chặn trắng ở admin/manage/user/service; cache theo org', () => {
    for (const f of ['src/lib/admin-ops.ts', 'src/lib/manage-api.ts', 'src/lib/user-token.ts']) {
      const s = src(f);
      expect(s).toContain('res.Token.trim()');
      expect(s).toContain("if (!token) throw new Error('API gốc cấp mã truy cập không hợp lệ')");
      expect(s).not.toContain('token: res.Token');
      expect(s).not.toContain('return res.Token');
    }
    const userToken = src('src/lib/user-token.ts');
    expect(userToken).toContain('cachedServiceToken?.key === key');
    expect(userToken).toContain('serviceInflight?.key === key');
  });
});

describe('dot-1637 ngày/timestamp invalid fail-closed', () => {
  it('todayStr/addDaysStr: invalid/không tồn tại/Infinity -> hôm nay/null, thật giữ', () => {
    expect(todayStr(new Date(2026, 11, 12))).toBe('2026-12-12');
    expect(todayStr(new Date('không phải ngày'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayStr(null as unknown as Date)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(addDaysStr('2026-12-12', 30)).toBe('2027-01-11');
    expect(addDaysStr('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysStr('2026-02-31', 1)).toBeNull();
    expect(addDaysStr('2026-13-01', 1)).toBeNull();
    expect(addDaysStr('2026-12-12', Infinity)).toBeNull();
    expect(addDaysStr('2026-12-12', 1.5)).toBeNull();
    expect(addDaysStr(null as unknown as string, 1)).toBeNull();
    expect(addDaysStr('0099-01-01', 1)).toBe('0099-01-02');
  });

  it('timestamp manage/hosp: invalid không NaN, thật giữ nguyên format gốc', () => {
    const d = new Date(Date.UTC(2026, 11, 11, 20, 4, 5)); // dot-2050: instant UTC -> 03:04 ICT hôm sau
    expect(formatManageTimestamp(d)).toBe('2026-12-12 03:04:05');
    expect(formatHospTimestamp(d)).toBe('2026-12-12T03:04:05');
    expect(formatManageTimestamp(new Date('x'))).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(formatHospTimestamp(null as unknown as Date)).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/,
    );
  });
});

describe('dot-1637 chi tiết người dùng không 404 giả vì limit 10', () => {
  it('route detail lấy cùng trần lọc khoa rồi khớp account chính xác', () => {
    const route = src('src/app/api/nguoi-dung/[account]/route.ts');
    expect(route).toContain('limit: DEPT_FILTER_FETCH_LIMIT');
    expect(route).not.toContain('limit: 10');
    expect(route).toContain('findUserByAccount(page.rows, account)'); // dot-1905: helper trim phia dong, literal cu stale
  });
});
