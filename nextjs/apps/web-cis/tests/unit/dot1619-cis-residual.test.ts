import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collapseSearchWhitespace, safeCount } from '@/lib/text-normalize';
import { serviceTokenCacheKey, tokenCacheExpiresAtMs } from '@/lib/user-token';
import { getCachedFullList, paginateRows, yzztLabel } from '@/lib/manage-api';
import { normalizeRoleIdList } from '@/lib/baseapi';
import { InHosPatientRowSchema } from '@/lib/settapi';
import { TreatmentInfoSchema } from '@/lib/cis-api';
import {
  coerceWriteArgs,
  findCisWriteAction,
  isValidWriteDateTime,
  validateCisWriteArgs,
} from '@/lib/cis-write';
import { adoptTargetFromRequest } from '@/lib/sso-adopt';

/**
 * dot-1619 residual chắc chắn (stacked dot-1607):
 * 1) Cache token: token dịch vụ cache toàn cục trả token tổ chức A cho
 *    tổ chức B; exp đã qua/cực lớn giữ cache mãi; app/CIS token xin
 *    song song không gộp; full-list LIS/PACS key đệm + loader song song.
 * 2) Số đếm/phân trang: total/records âm/thập phân/nhỏ hơn số dòng
 *    hiện thô; paginateRows page=0 slice từ cuối; page vượt cuối hiện
 *    'Trang 999/5' ở Dictionary/LIS-PACS/Users.
 * 3) Write validate: gọi thẳng BFF lọt number chữ/âm, option ngoài
 *    danh sách, ngày không tồn tại, text object; coerce cũng vậy.
 * 4) Adopt next không an toàn ở kênh đầu chặn deep-link dự phòng;
 *    role ['   '] chặn enrich menu; yplx thập phân/âm gửi upstream;
 *    census field số vỡ parse cả danh sách; NaN hiện thô Yzzt/ô E4.
 * 5) Component: kết quả ghi trắng, HTTP lỗi kèm ok:true báo thành
 *    công (login/workspace/drug/encounter/patient), JSON hỏng ném thô,
 *    tìm danh mục 2 dấu cách trượt, panel chặn ô trắng.
 * KcApply wrong-portal giữ blocked không chạm, Shell không chạm.
 */

const jwt = (exp: unknown) =>
  `a.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.c`;

describe('dot-1619 token cache', () => {
  it('tokenCacheExpiresAtMs: exp qua/âm/cực lớn không giữ cache mãi', () => {
    const now = 1_700_000_000_000;
    expect(tokenCacheExpiresAtMs(jwt(0), now)).toBe(now);
    expect(tokenCacheExpiresAtMs(jwt(-5), now)).toBe(now);
    expect(tokenCacheExpiresAtMs(jwt(1e308), now)).toBe(now + 3_600_000);
    expect(tokenCacheExpiresAtMs(jwt(now / 1000 + 600), now)).toBe(now + 600_000);
    expect(tokenCacheExpiresAtMs('khong-phai-jwt', now)).toBe(now + 60_000);
  });

  it('serviceTokenCacheKey tách tổ chức/tài khoản, app-token dùng chung', () => {
    expect(serviceTokenCacheKey(' ORG-A ', ' svc ')).toBe('svc@ORG-A');
    expect(serviceTokenCacheKey('ORG-B', 'svc')).not.toBe(
      serviceTokenCacheKey('ORG-A', 'svc'),
    );
    expect(serviceTokenCacheKey('ORG-A', '  ')).toBe('app-token');
    expect(serviceTokenCacheKey('ORG-B', null)).toBe('app-token');
  });

  it('getCachedFullList key đệm dùng chung cache, loader song song gộp 1', async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 5));
      return [{ id: calls }];
    };
    const key = `dot1619-${Date.now()}`;
    const [a, b] = await Promise.all([
      getCachedFullList(` ${key} `, loader),
      getCachedFullList(key, loader),
    ]);
    expect(calls).toBe(1);
    expect(a).toEqual(b);
    const c = await getCachedFullList(`  ${key}`, loader);
    expect(calls).toBe(1);
    expect(c).toEqual(a);
  });
});

describe('dot-1619 số đếm/phân trang', () => {
  it('safeCount chuẩn hoá âm/thập phân/không hữu hạn/nhỏ hơn dòng thật', () => {
    expect(safeCount(-3, 5)).toBe(5);
    expect(safeCount(2.9, 0)).toBe(2);
    expect(safeCount(NaN, 4)).toBe(4);
    expect(safeCount(Infinity, 4)).toBe(4);
    expect(safeCount(' 12 ', 5)).toBe(12);
    expect(safeCount('abc', 5)).toBe(5);
    expect(safeCount(20, 5)).toBe(20);
    expect(safeCount(0, 0)).toBe(0);
  });

  it('paginateRows page/pageSize lệch không slice từ cuối, vượt cuối vẫn rỗng', () => {
    const rows = Array.from({ length: 30 }, (_, i) => ({ id: i + 1 }));
    expect(paginateRows(rows, 0, 10).data[0]).toEqual({ id: 1 });
    expect(paginateRows(rows, NaN, Infinity).data).toHaveLength(1);
    expect(paginateRows(rows, 2.9, 10.9).data[0]).toEqual({ id: 11 });
    expect(paginateRows(rows, 99, 10).data).toEqual([]);
    expect(paginateRows(rows, 2, 10).data[0]).toEqual({ id: 11 });
  });

  it('collapseSearchWhitespace gộp 2 dấu cách; yzztLabel NaN không hiện thô', () => {
    expect(collapseSearchWhitespace('Khoa  Noi')).toBe('Khoa Noi');
    expect(yzztLabel(NaN)).toBe('Không rõ');
    expect(yzztLabel(Infinity)).toBe('Không rõ');
    expect(yzztLabel(2)).toBe('Thực hiện');
  });
});

describe('dot-1619 write validate/coerce', () => {
  const audit = findCisWriteAction('duyet-y-lenh', 'submitOrderListbyPat')!;
  const exec = findCisWriteAction('thuc-hien-y-lenh', 'submitOrderExecutionList')!;

  it('validate chặn number chữ/âm, option lạ, text object; chuỗi số đệm vẫn nhận', () => {
    expect(validateCisWriteArgs(audit, { patList: '01', Yzxz: 'abc' })?.error).toContain('không hợp lệ');
    expect(validateCisWriteArgs(audit, { patList: '01', Yzxz: -1 })?.error).toContain('không hợp lệ');
    expect(validateCisWriteArgs(audit, { patList: '01', Yzxz: 99 })?.error).toContain('không hợp lệ');
    expect(validateCisWriteArgs(audit, { patList: { id: 1 }, Yzxz: 1 })?.error).toContain('không hợp lệ');
    expect(validateCisWriteArgs(audit, { patList: '01', Yzxz: ' 2 ' })).toBeNull();
    expect(validateCisWriteArgs(audit, { patList: '01', Yzxz: 1 })).toBeNull();
  });

  it('validate/coerce chặn ngày không tồn tại, ngày thật vẫn nhận', () => {
    expect(isValidWriteDateTime('2026-02-30', 'date')).toBe(false);
    expect(isValidWriteDateTime('2026-02-28', 'date')).toBe(true);
    expect(isValidWriteDateTime('2026-12-20T25:00', 'datetime')).toBe(false);
    expect(isValidWriteDateTime('2026-12-20T08:30', 'datetime')).toBe(true);
    expect(
      validateCisWriteArgs(exec, { orderList: [], lyxh: 1, zxrq: '2026-13-01T08:00' })?.error,
    ).toContain('Ngày/giờ');
    expect(
      coerceWriteArgs(exec, { orderList: '[]', lyxh: '1', zxrq: '2026-02-30T08:00' }),
    ).toHaveProperty('error');
    expect(
      coerceWriteArgs(audit, { patList: '01', Yzxz: '99' }),
    ).toHaveProperty('error');
    expect(
      coerceWriteArgs(exec, { orderList: '[]', lyxh: '1', zxrq: '2026-12-20T08:30' }),
    ).toEqual({ args: { orderList: [], lyxh: 1, zxrq: '2026-12-20T08:30' } });
  });
});

describe('dot-1619 adopt/role/schema lỏng', () => {
  const req = (next: string, header: string) => ({
    nextUrl: { searchParams: new URLSearchParams({ next }) },
    url: `http://127.0.0.1/api/auth/sso-adopt?next=${encodeURIComponent(next)}`,
    headers: { get: (n: string) => (n === 'x-adopt-next' ? header : null) },
  });

  it('next không an toàn ở kênh đầu lùi deep-link header, guard không nới', () => {
    expect(adoptTargetFromRequest(req('https://evil.example', '/dang-ky-kham'))).toBe('/dang-ky-kham');
    expect(adoptTargetFromRequest(req('//evil.example', '/kham-benh'))).toBe('/kham-benh');
    expect(adoptTargetFromRequest(req('/\\evil', '/kham-benh'))).toBe('/kham-benh');
    expect(adoptTargetFromRequest(req('https://evil.example', '//evil.example'))).toBe('/');
    expect(adoptTargetFromRequest(req('/', '/kham-benh'))).toBe('/');
    expect(adoptTargetFromRequest(req('/kham-benh', '/dang-ky-kham'))).toBe('/kham-benh');
  });

  it('normalizeRoleIdList trim/bỏ trắng/trùng', () => {
    expect(normalizeRoleIdList(['  ', ' R1 ', 'R1', 'R2'])).toEqual(['R1', 'R2']);
    expect(normalizeRoleIdList(['   '])).toEqual([]);
    expect(normalizeRoleIdList(null)).toEqual([]);
  });

  it('census/E4 field số không vỡ parse, NaN thành null', () => {
    const row = InHosPatientRowSchema.parse({ zyh: 1000, zybz: 3, zyts: '12', nl: 25 });
    expect(row.zyh).toBe('1000');
    expect(row.zybz).toBe('3');
    expect(row.zyts).toBe(12);
    expect(InHosPatientRowSchema.parse({ zyts: 'abc' }).zyts).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: NaN }).mjzbz).toBeNull();
    expect(TreatmentInfoSchema.parse({ mjzbz: 1 }).mjzbz).toBe('1');
  });
});

describe('dot-1619 guard tĩnh component/cache', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('token inflight + invoke HTTP/JSON + sett parse guard có mặt', () => {
    expect(read('src/lib/catalog.ts')).toContain('catalogTokenInflight');
    expect(read('src/lib/manage-api.ts')).toContain('appTokenInflight');
    expect(read('src/lib/cis-api.ts')).toContain('cisTokenInflight');
    expect(read('src/lib/cis-api.ts')).toContain('!res.ok || json.code !== 10000');
    expect(read('src/lib/settapi.ts')).toContain('SettResponseSchema.safeParse');
    expect(read('src/lib/baseapi.ts')).toContain('normalizeRoleIdList(operator.roleIdList)');
  });

  it('component HTTP-ok/blank/total/page clamp có mặt, Shell không chạm', () => {
    expect(read('src/components/LoginForm.tsx')).toContain('!res.ok || json?.ok !== true');
    expect(read('src/components/CisWriteForm.tsx')).toContain("firstNonBlank(json.data) || 'Thành công'");
    expect(read('src/components/CisWorkspace.tsx')).toContain('cisWorkspacePageState(slug, json.data)'); // dot-2205: bỏ safeCount(records) lùi/nâng tổng, fail-closed theo spec từng method
    expect(read('src/components/CatalogClient.tsx')).toContain('collapseSearchWhitespace');
    expect(read('src/components/DictionaryLookup.tsx')).toContain('page > totalPages');
    expect(read('src/components/LisPacsBrowser.tsx')).toContain('page > totalPages');
    expect(read('src/app/nguoi-dung/UsersClient.tsx')).toContain('usersPageState<UserRow>(body, (page - 1) * pageSize, pageSize)'); // dot-2197: bỏ safeCount/objectRows lọc lặng, fail-closed usersPageState
    // dot-2185: guard rows-mảng chuyển vào drugDictPageState
    // (lib/drug-usage-dict) fail-closed theo spec BFF paginate.
    expect(read('src/components/DrugUsageDictionary.tsx')).toContain('drugDictPageState<DrugUsage>(json, up, ROWS_PER_PAGE)');
    // dot-2134: guard nodes-mảng chuyển vào menuPayloadState
    // (lib/menu, đồng bộ dot-2133), RealMenu giữ ok!==true.
    expect(read('src/components/RealMenu.tsx')).toContain('menuPayloadState(json?.data)');
    expect(read('src/components/RealMenu.tsx')).toContain('json?.ok !== true');
    expect(read('src/components/BlockedPanel.tsx')).toContain('firstNonBlank(endpoint)');
  });
});
