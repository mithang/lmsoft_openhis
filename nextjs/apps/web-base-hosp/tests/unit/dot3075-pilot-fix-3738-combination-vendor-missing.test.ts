import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BaseApiError } from '@/lib/base-api';
import { catalogFallbackMode } from '@/lib/combination-fake-catalog';
import {
  COMBINATION_VENDOR_MISSING_SUB_CODE,
  combinationVendorMissingEmpty,
} from '@/lib/combination-vendor-missing';

/**
 * dot-3075 (pilot vòng 37/38, slice 2): lưới đối chiếu danh mục
 * Combination_GetMldzxxList join xt_mldz và 3 lưới BHYT
 * GetYpypxxList/GetYbclxxList/GetYbxmxxList đọc view/bảng vendor
 * vw_gb_/G_yb_ vắng trên demo DB -> SqlException 208 bị
 * ApiControllerBase sanitize thành lỗi kết nối DB chung + BFF 502
 * đỏ, dù đây là thiếu DDL vendor đã biết, không phải hạ tầng hỏng
 * và không phải dữ liệu thật rỗng.
 *
 * Quyết định senior tự approve: KHÔNG bịa DDL/seed bảng vendor
 * (schema thật chưa có, seed ZZFAKE vào bảng tự dựng sẽ trình như
 * danh mục BHYT thật). HOSP.API bắt đúng 208 (tiền lệ dot-2413)
 * thành Fail sub_code VENDOR_TABLE_MISSING nêu tên bảng; BFF chỉ
 * map đúng 4 action đọc này + đúng sub_code/bảng thành rỗng kèm
 * ghi chú tiếng Việt có dấu (200, kind tường minh); lỗi DB khác
 * giữ 502. Catalog vẫn hiện mẫu ZZFAKE gắn nhãn giả như dot-2780,
 * lưới BHYT rỗng + ghi chú, không giả dữ liệu thật.
 */

const missing = (table: string) =>
  new BaseApiError(
    `Bảng danh mục BHYT (${table}) chưa có trong cơ sở dữ liệu`,
    40004,
    COMBINATION_VENDOR_MISSING_SUB_CODE,
  );

describe('dot3075 BFF map bảng vendor vắng thành rỗng + ghi chú', () => {
  it('GetMldzxxList + xt_mldz -> paged rỗng, ghi chú có dấu nêu bảng', () => {
    const out = combinationVendorMissingEmpty(
      'Combination_GetMldzxxList',
      missing('xt_mldz'),
    );
    expect(out?.kind).toBe('VENDOR_TABLE_MISSING');
    expect(out?.data).toEqual({ rows: [], total: 0, records: 0, page: 1 });
    expect(out?.notice).toContain('xt_mldz');
    expect(out?.notice).toContain('chưa có trong cơ sở dữ liệu');
    expect(out?.notice).toContain('không phải dữ liệu BHYT thật');
  });

  it('3 lưới BHYT -> mảng rỗng đúng shape thành công, ghi chú nêu view/bảng', () => {
    const cases: Array<[string, string]> = [
      ['Combination_GetYpypxxList', 'vw_gb_ypxx'],
      ['Combination_GetYpypxxList', 'G_yb_wm_tcmpat_info_b'],
      ['Combination_GetYbclxxList', 'vw_gb_clxx'],
      ['Combination_GetYbclxxList', 'G_yb_mcs_info_b'],
      ['Combination_GetYbxmxxList', 'vw_gb_sfxm'],
      ['Combination_GetYbxmxxList', 'G_yb_ylfuxm_new_list_b'],
    ];
    for (const [action, table] of cases) {
      const out = combinationVendorMissingEmpty(action, missing(table));
      expect(out?.data, `${action}/${table}`).toEqual([]);
      expect(out?.notice, `${action}/${table}`).toContain(table);
      expect(out?.notice).toContain('chưa có trong cơ sở dữ liệu');
    }
  });

  it('không nuốt lỗi khác: sai action/bảng/sub_code/code -> null (giữ 502)', () => {
    // Action hệ thống khác không thuộc phạm vi slice này.
    expect(
      combinationVendorMissingEmpty('Combination_GetYpxxList', missing('xt_mldz')),
    ).toBeNull();
    // Bảng lạ không thuộc action -> không suy diễn thiếu vendor.
    expect(
      combinationVendorMissingEmpty(
        'Combination_GetMldzxxList',
        missing('Sys_User'),
      ),
    ).toBeNull();
    expect(
      combinationVendorMissingEmpty(
        'Combination_GetYpypxxList',
        missing('xt_mldz'),
      ),
    ).toBeNull();
    // Lỗi DB chung đã sanitize (20000, không sub_code riêng) giữ 502.
    expect(
      combinationVendorMissingEmpty(
        'Combination_GetMldzxxList',
        new BaseApiError(
          'Không kết nối được cơ sở dữ liệu, vui lòng liên hệ quản trị viên',
          20000,
          'INTERNAL_SERVER_ERROR',
        ),
      ),
    ).toBeNull();
    // FAIL nghiệp vụ thường (40004 không sub_code) không thành rỗng giả.
    expect(
      combinationVendorMissingEmpty(
        'Combination_GetMldzxxList',
        new BaseApiError('Bảng (xt_mldz) chưa có', 40004),
      ),
    ).toBeNull();
    expect(combinationVendorMissingEmpty('Combination_GetMldzxxList', null)).toBeNull();
    expect(
      combinationVendorMissingEmpty('Combination_GetMldzxxList', 'xt_mldz'),
    ).toBeNull();
  });

  it('catalog: ghi chú bảng vắng vẫn mở mẫu ZZFAKE, rỗng thật không đổi', () => {
    expect(
      catalogFallbackMode({ loading: false, error: '', total: 0, notice: 'x' }),
    ).toBe('fake-fallback');
    expect(
      catalogFallbackMode({ loading: false, error: '', total: 0, notice: '' }),
    ).toBe('empty-honest');
    expect(
      catalogFallbackMode({ loading: true, error: '', total: null, notice: 'x' }),
    ).toBe('loading');
  });
});

describe('dot3075 wiring HOSP.API + BFF + UI', () => {
  const root = process.cwd();
  const api = readFileSync(
    join(
      root,
      '../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
    ),
    'utf8',
  );
  const bff = readFileSync(join(root, 'src/lib/base-bff.ts'), 'utf8');
  const client = readFileSync(
    join(root, 'src/app/to-chuc/to-hop/CombinationClient.tsx'),
    'utf8',
  );

  it('API bắt đúng SqlException 208 cho 4 action, Fail nêu bảng + sub_code', () => {
    expect(api).toContain('IsMissingTableError');
    expect(api).toContain('VENDOR_TABLE_MISSING');
    expect(api).toContain('xt_mldz');
    expect(api).toContain('vw_gb_ypxx');
    expect(api).toContain('G_yb_wm_tcmpat_info_b');
    expect(api).toContain('vw_gb_clxx');
    expect(api).toContain('G_yb_mcs_info_b');
    expect(api).toContain('vw_gb_sfxm');
    expect(api).toContain('G_yb_ylfuxm_new_list_b');
    expect(api).toMatch(/if \(!IsMissingTableError\(ex\)\) throw;/);
  });

  it('BFF trả 200 rỗng + notice/kind thay 502 chỉ qua helper', () => {
    expect(bff).toContain('combinationVendorMissingEmpty');
    expect(bff).toContain('notice: vendorMissing.notice');
    expect(bff).toContain('kind: vendorMissing.kind');
  });

  it('UI hiện ghi chú hệ thống + BHYT, catalog fallback theo notice', () => {
    expect(client).toContain('sysNotice');
    expect(client).toContain('ybNotice');
    expect(client).toContain('notice: sysNotice');
    expect(client).toMatch(/role="note"/);
  });
});
