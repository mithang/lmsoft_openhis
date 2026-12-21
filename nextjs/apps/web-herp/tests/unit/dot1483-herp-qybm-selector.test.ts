import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HERP_READ_ACTIONS, wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  YY_SUPPLIER_SELECTOR_ACTION, YY_VARIANTS, buildYyQuery,
  buildYySupplierQuery, mapYySupplierOptions,
} from '@/lib/mua-hang-yy';

/**
 * dot-1483: floating selector QYBM trong YyQueryView (residual
 * dot-1467: ô text mã py).
 * Gốc QueryYY151/152/154/157: ô #qy "Tên doanh nghiệp" +
 * placeholder "Vui lòng chọn doanh nghiệp" + hidden #qybm;
 * newtouchBatchFloatingSelector url /Storage/GetSupplierList,
 * ajaxparameters key=#qy, colModel Id ẩn/Mã=py/Nhà cung cấp=name,
 * chọn dòng -> #qybm=data-py, #qy=data-name; getPostData
 * QYBM=#qybm. StorageController.GetSupplierList(key): zt=Enable,
 * py|name Contains key hoặc key rỗng, supplierType null|2.
 * Backend Herp.API StorageSupplierList cùng predicate (thêm
 * OrganizeId), request {key}; BFF allowlist 'rows' đã có.
 * YY164 gốc ô text #qybm "Mã doanh nghiệp" — giữ text.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const qybmOf = (code: string) =>
  YY_VARIANTS[code].searchFields.find((f) => f.name === 'QYBM');

describe('dot-1483 Herp QYBM selector', () => {
  it('chỉ 151/152/154/157 có selector gốc, nhãn/placeholder đúng gốc; 164 giữ text', () => {
    for (const code of ['151', '152', '154', '157']) {
      const f = qybmOf(code);
      expect(f?.supplierSelector, code).toBe(true);
      expect(f?.label, code).toBe('Tên doanh nghiệp');
      expect(f?.placeholder, code).toBe('Vui lòng chọn doanh nghiệp');
    }
    const f164 = qybmOf('164');
    expect(f164?.supplierSelector).toBeUndefined();
    expect(f164?.label).toBe('Mã doanh nghiệp');
    for (const code of ['155', '158', '159', '160', '161', '162']) {
      expect(qybmOf(code), code).toBeUndefined();
    }
    // Thứ tự/tập ô tìm không đổi so dot-1467 (chỉ đổi cách nhập QYBM).
    expect(YY_VARIANTS['151'].searchFields.map((f) => f.name))
      .toEqual(['QSRQ', 'JZRQ', 'DDLX', 'CGFS', 'DJTXF', 'QYBM', 'CGLX', 'DDMXBH']);
    expect(YY_VARIANTS['164'].searchFields.map((f) => f.name)).toEqual(['QYBM', 'QYMC']);
  });

  it('nguồn selector: StorageSupplierList trong allowlist, query key như gốc', () => {
    expect(YY_SUPPLIER_SELECTOR_ACTION).toBe('StorageSupplierList');
    expect(HERP_READ_ACTIONS.StorageSupplierList).toBe('rows');
    expect(buildYySupplierQuery('  cong ty a ')).toEqual({
      action: 'StorageSupplierList', key: 'cong ty a',
    });
    // Bấm ô khi trống: key rỗng -> backend trả mọi NCC hiệu lực như gốc.
    expect(buildYySupplierQuery('')).toEqual({
      action: 'StorageSupplierList', key: '',
    });
    // BFF không bọc/sửa payload selector (key phẳng vào {key} backend).
    expect(wrapHerpParamPayload('StorageSupplierList', { key: 'py1' }))
      .toEqual({ key: 'py1' });
  });

  it('map option Mã=py + Nhà cung cấp=name, bỏ thiếu py, không bịa', () => {
    expect(mapYySupplierOptions([
      { Id: '1', py: 'CTA', name: 'Công ty A' },
      { Id: '2', py: 'CTB', name: '' },
      { Id: '3', py: '', name: 'Thiếu mã' },
      { Id: '4', name: 'Không py' },
      { Id: '5', py: 'CTA', name: 'Công ty A2' },
      null, 'lạ',
    ])).toEqual([
      { py: 'CTA', name: 'Công ty A' },
      { py: 'CTB', name: 'CTB' },
      { py: 'CTA', name: 'Công ty A2' },
    ]);
    // dot-2149: spec BFF StorageSupplierList kind 'rows' nên
    // data luôn mảng; {rows}/null/{data} là lạ -> fail-closed
    // ném lỗi thay [] giả, [] thật giữ nguyên (xem dot2149 test).
    expect(() => mapYySupplierOptions({ rows: [{ py: 'X', name: 'X Co' }] }))
      .toThrow('Dữ liệu trả về không đúng định dạng');
    expect(() => mapYySupplierOptions(null))
      .toThrow('Dữ liệu trả về không đúng định dạng');
    expect(() => mapYySupplierOptions({ data: [] }))
      .toThrow('Dữ liệu trả về không đúng định dạng');
    expect(mapYySupplierOptions([])).toEqual([]);
  });

  it('payload YyQuery không đổi: QYBM=py đã chọn, trường khác nguyên dot-1467', () => {
    const picked = mapYySupplierOptions([{ py: 'CTA', name: 'Công ty A' }])[0];
    expect(buildYyQuery('154', {
      QSRQ: '2026-12-01', JZRQ: '2026-12-20', QYBM: picked.py, PSDH: 'P1',
    })).toEqual({
      yy: '154', QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA', PSDH: 'P1',
    });
    // Chưa chọn (QYBM rỗng) thì không gửi QYBM, không gửi tên doanh nghiệp.
    expect(buildYyQuery('151', { DJTXF: '1', QYBM: '' }))
      .toEqual({ yy: '151', DJTXF: '1' });
    expect(wrapHerpParamPayload('YyQuery', {
      yy: '157', QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA', FPH: 'F1',
    })).toEqual({
      yy: '157',
      main: { QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA', FPH: 'F1' },
    });
  });

  it('component: gõ tìm/chọn đúng gốc, không tự tải khi mở trang/đổi mã', () => {
    const view = read('src/components/YyQueryView.tsx');
    expect(view).toContain('f.supplierSelector');
    expect(view).toContain('buildYySupplierQuery');
    expect(view).toContain('mapYySupplierOptions');
    // Chọn dòng: QYBM=py (hidden gốc), ô hiện tên (#qy gốc).
    expect(view).toContain('QYBM: option.py');
    expect(view).toContain('setSupplierText(option.name)');
    // Sửa tay xóa QYBM đã chọn, không gửi py cũ.
    expect(view).toContain("QYBM: ''");
    // Chỉ gọi khi bấm/gõ (clickautotrigger/keyup gốc), không useEffect.
    expect(view).toContain('onFocus={() => void loadSuppliers(supplierText)}');
    expect(view).toContain('onSupplierText');
    expect(view).not.toContain('useEffect');
    // Caption + cột Mã/Nhà cung cấp của selector gốc.
    expect(view).toContain('Nhà cung cấp vật tư');
    expect(view).toContain('{o.py}');
    expect(view).toContain('{o.name}');
    // Đổi mã YY reset selector, không mang QYBM/tên sang mã khác.
    expect(view).toContain('resetSupplier()');
  });
});
