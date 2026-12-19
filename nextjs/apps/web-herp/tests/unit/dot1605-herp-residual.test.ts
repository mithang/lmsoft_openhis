import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPPLIER_TYPE_LABELS } from '@/lib/danh-muc-grid';

/**
 * dot-1605 (xếp chồng dot-1589): residual chắc chắn form/lưới
 * danh mục đơn giản chưa rà theo gốc:
 * - nha-cung-cap: Supplier/Form thiếu zipCode Mã bưu điện +
 *   jszq Chu kỳ thanh toán (entity/SupplierApp nhận đủ), nhãn
 *   Tên/Viết tắt đầu/Điện thoại công ty/Loại công ty (mặc định
 *   Distributor=2), zt checkbox Hiệu lực; Supplier/Index thiếu
 *   cột supplierType formatter EnumSupplierType/zipCode/fax/
 *   khhzh/CreatorCode/CreateTime (Last*/OrganizeId hidden gốc).
 * - don-vi/loai/phuong-thuc: ProductUnit/ProductType/
 *   ProductCrkfs Form zt là checkbox Hiệu lực checked, không
 *   phải select Trạng thái; Index bổ sung Người tạo/Thời gian
 *   tạo/Sửa lần cuối/Thời gian sửa lần cuối; thứ tự/nhãn/
 *   placeholder ô form đúng gốc (loai remark trước px,
 *   phuong-thuc crkbz Cờ trước crkfsmc).
 * productCode dot-1310 BLOCKED không mở lại (khóa ở dưới).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP_WEB = 'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas';

describe('dot-1605 Herp residual form/lưới danh mục', () => {
  it('nha-cung-cap form bổ sung zipCode/jszq + nhãn gốc, lưới đủ cột Index', () => {
    const form = readRepo(`${HERP_WEB}/SupplierManage/Views/Supplier/Form.cshtml`);
    for (const id of ['name', 'py', 'zipCode', 'tel', 'fax', 'address', 'khh', 'khhzh', 'sh', 'jszq']) {
      expect(form).toContain(`id="${id}"`);
    }
    expect(form).toContain('Mã bưu điện');
    expect(form).toContain('Chu kỳ thanh toán');
    expect(form).toContain('Điện thoại công ty');
    expect(form).toContain('Loại công ty');
    expect(form).toContain('EnumSupplierType.Distributor');
    const index = readRepo(`${HERP_WEB}/SupplierManage/Views/Supplier/Index.cshtml`);
    for (const col of ['supplierType', 'zipCode', 'fax', 'khhzh', 'CreatorCode', 'CreateTime']) {
      expect(index).toContain(col);
    }
    const page = read('src/app/nha-cung-cap/page.tsx');
    expect(page).toContain("{ name: 'zipCode', label: 'Mã bưu điện' }");
    expect(page).toContain("{ name: 'jszq', label: 'Chu kỳ thanh toán' }");
    expect(page).toContain("{ name: 'name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }");
    expect(page).toContain("{ name: 'py', label: 'Viết tắt đầu', required: true }");
    expect(page).toContain("{ name: 'tel', label: 'Điện thoại công ty' }");
    expect(page).toContain("{ name: 'supplierType', label: 'Loại công ty', type: 'select', defaultValue: '2'");
    expect(page).toContain("{ name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' }");
    expect(page).not.toContain("label: 'Trạng thái', type: 'select'");
    for (const col of ['supplierType', 'zipCode', 'fax', 'khhzh', 'CreatorCode', 'CreateTime']) {
      expect(page).toContain(`{ key: '${col}'`);
    }
    expect(page).toContain('format: SUPPLIER_TYPE_LABELS');
    expect(SUPPLIER_TYPE_LABELS).toEqual({
      '0': 'Khác', '1': 'Nhà sản xuất', '2': 'Nhà phân phối',
    });
  });

  it('don-vi/loai/phuong-thuc zt checkbox Hiệu lực + cột audit Index gốc', () => {
    const cases: [string, string, string][] = [
      ['ProductManage/Views/ProductUnit/Form.cshtml', 'src/app/vat-tu/don-vi/page.tsx', 'name'],
      ['ProductManage/Views/ProductType/Form.cshtml', 'src/app/vat-tu/loai/page.tsx', 'name'],
      ['ProductManage/Views/ProductCrkfs/Form.cshtml', 'src/app/vat-tu/phuong-thuc/page.tsx', 'crkfsmc'],
    ];
    for (const [formPath, pagePath] of cases) {
      const form = readRepo(`${HERP_WEB}/${formPath}`);
      expect(form).toContain('id="zt" name="zt" type="checkbox" checked="checked"');
      const page = read(pagePath);
      expect(page).toContain("{ name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1' }");
      expect(page).not.toContain("label: 'Trạng thái', type: 'select'");
      for (const col of ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']) {
        expect(page).toContain(`{ key: '${col}'`);
      }
    }
    const loai = read('src/app/vat-tu/loai/page.tsx');
    // Thứ tự form gốc parentId/name/remark/px/zt.
    const order = ['parentId', 'name', 'remark', 'px', 'zt'].map(
      (n) => loai.indexOf(`{ name: '${n}'`),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(loai).toContain("placeholder: 'Vui lòng nhập thứ tự'");
    const phuongThuc = read('src/app/vat-tu/phuong-thuc/page.tsx');
    expect(phuongThuc.indexOf("{ name: 'crkbz', label: 'Cờ'"))
      .toBeLessThan(phuongThuc.indexOf("{ name: 'crkfsmc'"));
    expect(phuongThuc).toContain("label: 'Tên phương thức xuất/nhập kho'");
  });

  it('không còn formFields zt select Trạng thái; productCode BLOCKED giữ nguyên', () => {
    for (const p of [
      'src/app/nha-cung-cap/page.tsx', 'src/app/vat-tu/don-vi/page.tsx',
      'src/app/vat-tu/loai/page.tsx', 'src/app/vat-tu/phuong-thuc/page.tsx',
    ]) {
      expect(read(p)).not.toContain("{ name: 'zt', label: 'Trạng thái'");
    }
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain("toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }]");
    expect(vatTu).toContain("{ name: 'productCode', label: 'Mã vật tư', required: true }");
  });
});
