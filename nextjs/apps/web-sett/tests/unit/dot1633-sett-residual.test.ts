import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { encodeRedirectLocation, resolveSafeNextPath } from '@/lib/safe-next';
import { billItemsTotal, buildScheduleParadata, unpaidTotal } from '@/lib/booking-esb';
import { paginate } from '@/lib/drug-usage-dict';
import { decodeJwtExp as decodeAdminExp } from '@/lib/admin-ops';
import { decodeJwtExp as decodeManageExp } from '@/lib/manage-api';
import { decodeJwtExp as decodeUserExp } from '@/lib/user-token';
import { createSession, getSession } from '@/lib/session';

/**
 * dot-1633 Sett residual (stacked dot-1621 901fb26e0):
 * 1) safe-next còn lọt DEL/C1 control + runtime không phải chuỗi crash;
 *    đích tiếng Việt hợp lệ làm Location header ném TypeError (ByteString).
 * 2) nguoi-dung/[account] decodeURIComponent lần 2 trên params Next đã
 *    decode: account '100%' crash URIError, 'a%20b' tra sai thành 'a b'.
 * 3) Pagination query page=1e999/lẻ: drug-usage slice rỗng + page:null,
 *    registration gửi pagination.page=null/lẻ xuống gốc,
 *    buildScheduleParadata cùng lớp; rows khổng lồ lịch trực không trần.
 * 4) JWT exp=1e999 -> Infinity cache token vô hạn (3 bản decodeJwtExp).
 * 5) connection-status String(object)='[object Object]' + mất total
 *    {total,rows}; dashboard sp.yplx lặp/lạ không khớp option;
 *    cashier total records âm/lẻ; cache session/cashier/token phình
 *    vô hạn vì entry hết hạn không bao giờ bị quét.
 * Không đổi payload ghi/tiền, không đụng formatCellValue (package).
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

function jwtWithRawPayload(raw: string): string {
  const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64url');
  return `${b64('{"alg":"none"}')}.${b64(raw)}.sig`;
}

describe('dot-1633 safe-next DEL/C1 + Location tiếng Việt', () => {
  it('DEL/C1/không-phải-chuỗi -> /, path thật (kể cả tiếng Việt) giữ', () => {
    expect(resolveSafeNextPath('/tong-quan')).toBe('/tong-quan');
    expect(resolveSafeNextPath('/tổng-quan')).toBe('/tổng-quan');
    for (const v of ['/\u007f/evil.example', '/\u0085/evil.example', '/\u009f', '/a\u007fb']) {
      expect(resolveSafeNextPath(v)).toBe('/');
    }
    expect(resolveSafeNextPath(123 as unknown as string)).toBe('/');
    expect(resolveSafeNextPath({} as unknown as string)).toBe('/');
    expect(resolveSafeNextPath([] as unknown as string)).toBe('/');
  });

  it('Location chỉ encode ngoài ASCII: hết ByteString, giữ %XX/query/loginLocation', () => {
    // dot-1637 sửa assertion sai của dot-1633 (verify FAIL): encodeURI
    // mã hóa cả '%' thành %25 — a%20b thành a%2520b và loginLocation
    // next=%2Fca-truc thành %252Fca-truc mất deep-link. Helper mới chỉ
    // mã hóa ký tự ngoài ASCII, không nới guard safe-next ở trên.
    expect(encodeURI('/nguoi-dung/a%20b')).toBe('/nguoi-dung/a%2520b');
    expect(() => new Headers({ Location: '/tổng-quan' })).toThrow();
    const h = new Headers({ Location: encodeRedirectLocation('/tổng-quan?x=1#muc') });
    expect(h.get('location')).toBe('/t%E1%BB%95ng-quan?x=1#muc');
    expect(encodeRedirectLocation('/nguoi-dung/a%20b')).toBe('/nguoi-dung/a%20b');
    const loginLocation = `/login?next=${encodeURIComponent('/ca-truc')}`;
    expect(encodeRedirectLocation(loginLocation)).toBe('/login?next=%2Fca-truc');
    expect(resolveSafeNextPath(new URLSearchParams(loginLocation.split('?')[1]).get('next'))).toBe('/ca-truc');
    expect(src('src/app/api/auth/sso-adopt/route.ts')).toContain('Location: encodeRedirectLocation(location)');
    expect(src('src/app/api/auth/sso-adopt/route.ts')).not.toContain('encodeURI(location)');
  });
});

describe('dot-1633 nguoi-dung account không decode lần 2', () => {
  it('page + API route không còn decodeURIComponent trên params', () => {
    expect(src('src/app/nguoi-dung/[account]/page.tsx')).not.toContain('decodeURIComponent');
    expect(src('src/app/api/nguoi-dung/[account]/route.ts')).not.toContain('decodeURIComponent');
    // Chứng minh lỗi cũ thật: param đã decode '100%' decode nữa thì ném,
    // 'a%20b' (account thật chứa %20) bị biến thành 'a b'.
    expect(() => decodeURIComponent('100%')).toThrow(URIError);
    expect(decodeURIComponent('a%20b')).toBe('a b');
  });
});

describe('dot-1633 pagination Infinity/lẻ fail-closed', () => {
  it('paginate (drug-usage nay dùng chung): Infinity/lẻ/vượt trang clamp thật', () => {
    const rows = Array.from({ length: 25 }, (_, i) => i + 1);
    expect(paginate(rows, Infinity, 10)).toMatchObject({ page: 1, total: 25, totalPages: 3 });
    expect(paginate(rows, Infinity, 10).pageRows).toEqual(rows.slice(0, 10));
    expect(paginate(rows, 1.5, 2.9).pageRows).toEqual([1, 2]);
    expect(paginate(rows, 99, 10)).toMatchObject({ page: 3 });
    expect(paginate(rows, 99, 10).pageRows).toEqual([21, 22, 23, 24, 25]);
    expect(src('src/app/api/drug-usage/route.ts')).toContain('paginate(filtered, page, rows)');
  });

  it('registration route + settapi chỉ gửi page/rows nguyên, rows trần 50', () => {
    const route = src('src/app/api/sett/registration/route.ts');
    expect(route).toContain('Number.isInteger(rawPage)');
    expect(route).toContain('Number.isInteger(rawRows)');
    const api = src('src/lib/settapi.ts');
    expect(api).toContain('const safePage = Number.isInteger(page)');
    expect(api).toContain('pagination: { rows: safeRows, page: safePage }');
    expect(api).toContain('Math.min(100, params.rows)');
    // Chứng minh lỗi cũ: Infinity qua JSON thành null.
    expect(JSON.stringify({ page: Infinity })).toBe('{"page":null}');
  });

  it('buildScheduleParadata Infinity/lẻ -> mặc định, rows trần 100, thật giữ', () => {
    const bad = buildScheduleParadata({ page: Infinity, rows: 1.5 });
    expect(JSON.parse(String(bad.pagination))).toEqual({ page: 1, rows: 20, sidx: '', sord: '' });
    const huge = buildScheduleParadata({ page: 2, rows: 100000 });
    expect(JSON.parse(String(huge.pagination))).toEqual({ page: 2, rows: 100, sidx: '', sord: '' });
    const ok = buildScheduleParadata({ page: 2, rows: 10 });
    expect(JSON.parse(String(ok.pagination))).toEqual({ page: 2, rows: 10, sidx: '', sord: '' });
  });

  it('unpaidTotal/billItemsTotal rows runtime hỏng không crash, tổng thật giữ', () => {
    expect(unpaidTotal(null as unknown as [])).toBe(0);
    expect(billItemsTotal(undefined as unknown as [])).toBe(0);
    expect(unpaidTotal([{ zje: 15 }, { zje: '10.25' }])).toBeCloseTo(25.25);
    expect(billItemsTotal([{ je: 6.5 }])).toBeCloseTo(6.5);
  });
});

describe('dot-1633 JWT exp hữu hạn dương (3 bản decodeJwtExp)', () => {
  it('exp 1e999/âm/0/chuỗi/null-payload -> null; exp thật giữ', () => {
    for (const decode of [decodeAdminExp, decodeManageExp, decodeUserExp]) {
      expect(decode(jwtWithRawPayload('{"exp":1e999}'))).toBeNull();
      expect(decode(jwtWithRawPayload('{"exp":-5}'))).toBeNull();
      expect(decode(jwtWithRawPayload('{"exp":0}'))).toBeNull();
      expect(decode(jwtWithRawPayload('{"exp":"123"}'))).toBeNull();
      expect(decode(jwtWithRawPayload('null'))).toBeNull();
      expect(decode(jwtWithRawPayload('{"exp":1893456000}'))).toBe(1893456000);
      expect(decode('khong-phai-jwt')).toBeNull();
    }
  });
});

describe('dot-1633 connection-status/dashboard/cashier/cache', () => {
  it('connection-status không String(reason), đọc total {total,rows}', () => {
    const route = src('src/app/api/connection-status/route.ts');
    expect(route).not.toContain('String(r.reason)');
    expect(route).toContain('friendlyErrorMessage(r.reason');
    expect(route).toContain('Number.isInteger(total)');
  });

  it('dashboard select yplx hiện giá trị đã chuẩn hóa, không sp.yplx thô', () => {
    const page = src('src/app/page.tsx');
    expect(page).toContain("defaultValue={yplx ? String(yplx) : ''}");
    expect(page).not.toContain('defaultValue={sp.yplx');
  });

  it('cashier total qua bffCount; cache hết hạn được quét khi lớn', () => {
    const cashier = src('src/app/api/sett/cashier-desk/route.ts');
    expect(cashier).toContain('bffCount(reg.pagination?.records, rows.length)');
    expect(cashier).toContain('unpaidCache.size >= 500');
    expect(src('src/lib/session.ts')).toContain('store.size >= 1000');
    expect(src('src/lib/user-token.ts')).toContain('cache.size >= 500');
    expect(src('src/lib/hosp-api.ts')).toContain('bffNoteText(json?.data?.token)?.trim()');
  });

  it('createSession/getSession vẫn hoạt động sau prune-guard', () => {
    const s = createSession({ userId: 'u1', userCode: '000000' });
    expect(getSession(s.id)?.userCode).toBe('000000');
    expect(getSession('khong-ton-tai')).toBeNull();
  });
});
