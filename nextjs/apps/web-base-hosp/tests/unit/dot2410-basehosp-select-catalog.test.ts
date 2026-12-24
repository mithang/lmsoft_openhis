import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';
import {
  fetchProductUnits,
  filterProductUnits,
  productUnitFill,
  productUnitsFromRows,
} from '@/app/san-pham/don-vi-san-pham/product-unit-select';
import {
  agriCategoriesFromRows,
  agriFill,
  fetchAgriCategories,
  mzzybzLabel,
} from '@/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/agri-select';
import {
  fetchWardHeads,
  wardHeadFill,
  wardHeadsFromRows,
  WARD_HEAD_ROLES,
} from '@/app/thanh-toan/khu-phong/ward-head-select';

/**
 * dot-2410 (review vòng 14, A147/A225/A357 BFF-only nhóm Select):
 * - A147 ProductUnit/GetProductUnitSelectJson: Web MVC
 *   Areas/ProductManage ProductUnitController IQueryable(zt="1")
 *   ToList() không tổ chức/thứ tự; caller gốc Herp Product/Form
 *   bindSelect minUnit + unitId id="Id" text="name". HOSP.API
 *   ProductUnit_GetProductUnitSelectJson giữ đúng.
 * - A225 SysAgriInsuranceChargeCategory/GetListSelectJson:
 *   GetValidList(organizeId) = OrganizeId + zt="1" OrderBy px;
 *   caller SysChargeItem/Form + CommonLibrary/ChargeItemForm
 *   bindSelect #nbdlCode id="dlCode" text="dlmc". HOSP.API ép
 *   Org(session) nên organizeId client/"*" thư viện chung không
 *   được dùng (residual, không gửi giả).
 * - A357 Ward/Selectzccx: Views/Ward/Form floating selector
 *   kzr_gh xz=1 / hsz_gh xz=2 / kfzlsz_gh xz=3, cột Họ tên Name /
 *   Mã nhân viên gh / Chức danh zc, chọn điền gh. Repo Sys_Staff
 *   zt='1' + zc zrys/hsz/zlsz theo tổ chức phiên; xz khác 1/2 rơi
 *   nhánh zlsz nên UI chỉ gửi 1/2/3 tường minh.
 * Parser fail-closed, [] là rỗng thật, lỗi BFF giữ message server.
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function mockFetch(capture: string[], data: unknown, ok = true, status = 200) {
  return async (input: string) => {
    capture.push(input);
    return {
      ok,
      status,
      json: async () =>
        ok ? { ok: true, data } : { ok: false, error: 'Lỗi máy chủ gốc' },
    };
  };
}

const UNIT = {
  Id: 'wz-1',
  name: 'Hộp',
  remark: 'Đơn vị đóng gói',
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
};
const AGRI = {
  dlId: 7,
  dlCode: 'NB01',
  dlmc: 'Khám bệnh BH nông nghiệp',
  OrganizeId: 'org-1',
  py: 'KBBHNN',
  mzzybz: '1',
  px: 2,
  zt: '1',
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifierCode: null,
  LastModifyTime: null,
};

describe('dot2410 A147 ProductUnit select', () => {
  it('parse đúng entity zt=1, fill minUnit/unitId/dw như Herp Product/Form', () => {
    const rows = productUnitsFromRows([UNIT, { ...UNIT, Id: 'wz-2', name: 'Viên', remark: null }]);
    expect(rows).toHaveLength(2);
    expect(productUnitFill(rows[0])).toEqual({ minUnit: 'wz-1', unitId: 'wz-1', dw: 'Hộp' });
    expect(filterProductUnits(rows, 'viên').map((r) => r.Id)).toEqual(['wz-2']);
    expect(filterProductUnits(rows, 'wz-1')).toHaveLength(1);
    expect(productUnitsFromRows([])).toEqual([]);
  });

  it('fail-closed: zt khác 1, thiếu Id/name, trùng Id, data không phải mảng', () => {
    expect(() => productUnitsFromRows([{ ...UNIT, zt: '0' }])).toThrow();
    expect(() => productUnitsFromRows([{ ...UNIT, Id: ' ' }])).toThrow();
    expect(() => productUnitsFromRows([{ ...UNIT, name: '' }])).toThrow();
    expect(() => productUnitsFromRows([UNIT, { ...UNIT, name: 'Khác' }])).toThrow();
    expect(() => productUnitsFromRows(null)).toThrow();
    expect(() => productUnitsFromRows({ rows: [UNIT] })).toThrow();
  });

  it('fetch không tham số thừa; lỗi BFF giữ message server', async () => {
    const urls: string[] = [];
    await expect(fetchProductUnits(mockFetch(urls, [UNIT]))).resolves.toHaveLength(1);
    expect(urls).toEqual(['/api/base?action=ProductUnit_GetProductUnitSelectJson']);
    await expect(fetchProductUnits(mockFetch([], null, false, 502))).rejects.toThrow(
      'Lỗi máy chủ gốc',
    );
  });
});

describe('dot2410 A225 AgriInsurance select', () => {
  it('parse đúng GetValidList, nhãn mzzybz, fill nbdlCode=dlCode', () => {
    const rows = agriCategoriesFromRows([
      { ...AGRI, dlId: 6, dlCode: 'NB00', px: null, mzzybz: '0' },
      AGRI,
    ]);
    expect(rows.map((r) => r.dlCode)).toEqual(['NB00', 'NB01']);
    expect(mzzybzLabel('0')).toBe('Chung');
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('2')).toBe('Nội trú');
    expect(mzzybzLabel('')).toBe('');
    expect(agriFill(rows[1])).toEqual({ nbdlCode: 'NB01' });
    expect(agriCategoriesFromRows([])).toEqual([]);
  });

  it('fail-closed: zt khác 1, mzzybz lạ, dlId/px hỏng, trùng dlCode', () => {
    expect(() => agriCategoriesFromRows([{ ...AGRI, zt: '0' }])).toThrow();
    expect(() => agriCategoriesFromRows([{ ...AGRI, mzzybz: '3' }])).toThrow();
    expect(() => agriCategoriesFromRows([{ ...AGRI, dlId: 0 }])).toThrow();
    expect(() => agriCategoriesFromRows([{ ...AGRI, dlId: '7' }])).toThrow();
    expect(() => agriCategoriesFromRows([{ ...AGRI, px: 1.5 }])).toThrow();
    expect(() => agriCategoriesFromRows([AGRI, { ...AGRI, dlId: 8 }])).toThrow();
    expect(() => agriCategoriesFromRows(null)).toThrow();
  });

  it('fetch không gửi organizeId giả (API ép tổ chức phiên)', async () => {
    const urls: string[] = [];
    await expect(fetchAgriCategories(mockFetch(urls, [AGRI]))).resolves.toHaveLength(1);
    expect(urls).toEqual([
      '/api/base?action=SysAgriInsuranceChargeCategory_GetListSelectJson',
    ]);
    await expect(fetchAgriCategories(mockFetch([], null, false, 502))).rejects.toThrow(
      'Lỗi máy chủ gốc',
    );
  });
});

describe('dot2410 A357 Ward Selectzccx', () => {
  it('3 vai xz=1/2/3 đúng field form khu bệnh + nhãn chức danh repo', () => {
    expect(WARD_HEAD_ROLES).toEqual([
      { xz: 1, field: 'kzr_gh', label: 'Trưởng khoa' },
      { xz: 2, field: 'hsz_gh', label: 'Y tá trưởng' },
      { xz: 3, field: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng' },
    ]);
    const row = { Name: 'Nguyễn Văn A', gh: 'NV01', zc: 'Trưởng khoa' };
    expect(wardHeadsFromRows([row], 1)).toEqual([row]);
    expect(wardHeadsFromRows([], 2)).toEqual([]);
    expect(wardHeadFill(row, 1)).toEqual({ kzr_gh: 'NV01' });
    expect(wardHeadFill({ ...row, zc: 'Y tá trưởng' }, 2)).toEqual({ hsz_gh: 'NV01' });
  });

  it('fail-closed: zc lệch xz, thiếu gh/Name, trùng gh, xz ngoài 1/2/3', () => {
    const row = { Name: 'Nguyễn Văn A', gh: 'NV01', zc: 'Trưởng khoa' };
    expect(() => wardHeadsFromRows([row], 2)).toThrow();
    expect(() => wardHeadsFromRows([{ ...row, gh: '' }], 1)).toThrow();
    expect(() => wardHeadsFromRows([{ ...row, Name: ' ' }], 1)).toThrow();
    expect(() => wardHeadsFromRows([row, { ...row, Name: 'Khác' }], 1)).toThrow();
    expect(() => wardHeadsFromRows([], 0)).toThrow();
    expect(() => wardHeadsFromRows(null, 1)).toThrow();
  });

  it('fetch gửi xz tường minh; xz hỏng chặn trước khi gọi mạng', async () => {
    const urls: string[] = [];
    const data = [{ Name: 'Trần Thị B', gh: 'NV02', zc: 'Y tá trưởng' }];
    await expect(fetchWardHeads(mockFetch(urls, data), 2)).resolves.toHaveLength(1);
    expect(urls).toEqual(['/api/base?action=Ward_Selectzccx&xz=2']);
    await expect(fetchWardHeads(mockFetch(urls, data), 0)).rejects.toThrow();
    expect(urls).toHaveLength(1);
    await expect(fetchWardHeads(mockFetch([], null, false, 502), 1)).rejects.toThrow(
      'Lỗi máy chủ gốc',
    );
  });
});

describe('dot2410 wiring trang + allowlist', () => {
  it('3 trang gắn panel select, allowlist rows giữ nguyên', () => {
    expect(readApp('src/app/san-pham/don-vi-san-pham/page.tsx')).toContain(
      'ProductUnitSelectClient',
    );
    expect(
      readApp('src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/page.tsx'),
    ).toContain('AgriSelectClient');
    expect(readApp('src/app/thanh-toan/khu-phong/page.tsx')).toContain(
      'WardHeadSelectClient',
    );
    expect(BASE_READ_ACTIONS['ProductUnit_GetProductUnitSelectJson']).toBe('rows');
    expect(
      BASE_READ_ACTIONS['SysAgriInsuranceChargeCategory_GetListSelectJson'],
    ).toBe('rows');
    expect(BASE_READ_ACTIONS['Ward_Selectzccx']).toBe('rows');
  });

  it('nhãn field khu bệnh đúng form gốc (kzr/kfzlsz)', () => {
    const page = readApp('src/app/thanh-toan/khu-phong/page.tsx');
    // dot-2453: nhãn đúng nguyên văn Form gốc (không tiền tố Mã).
    expect(page).toContain("{ name: 'kzr_gh', label: 'Trưởng khoa' }");
    expect(page).toContain(
      "{ name: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng' }",
    );
    expect(page).not.toContain('Mã khoa trưởng');
  });
});
