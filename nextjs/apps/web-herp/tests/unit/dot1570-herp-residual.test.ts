import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CRKBZ_LABELS, PRODUCT_UNIT_COLUMNS, SUPPLIER_CONTACT_COLUMNS,
  WAREHOUSE_PRODUCT_COLUMNS, ZT_LABELS,
} from '@/lib/danh-muc-grid';
import {
  STORAGE_KZBZ_OPTIONS, STORAGE_WZZT_OPTIONS, STORAGE_XSLKC_OPTIONS,
} from '@/lib/kho-grid';
import { mapHerpSelectOptions } from '@/lib/herp-actions';

/**
 * dot-1570 (xếp chồng dot-1560): residual chắc chắn web-herp —
 * (1) 3 panel chi tiết còn tự suy Object.keys slice(0,8)
 * (WarehouseProducts/SupplierContacts/ProductUnits) -> cột tường
 * minh đúng colModel/SQL gốc, không lộ khóa kỹ thuật;
 * (2) filter tồn-kho/hết-hạn còn thiếu lb/kzbz/wzzt/xslkc của form
 * gốc (API/SQL đã nhận), mặc định hết-hạn kzbz/wzzt=1 xslkc=0
 * khác tồn-kho ''/''/1; lb nạp TypeTree id/text như bindSelect gốc;
 * (3) zt thô 1/0 ở 6 lưới inline + crkbz -> formatter Enumzt/
 * ProductCrkfs gốc. productCode (dot-1310 BLOCKED) không mở lại.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const keys = (cols: { key: string }[]) => cols.map((c) => c.key);

describe('dot-1570 Herp residual detail auto-grid + filters + zt', () => {
  it('cột 3 chi tiết đúng colModel/SQL gốc, không lộ khóa kỹ thuật', () => {
    expect(keys(WAREHOUSE_PRODUCT_COLUMNS)).toEqual([
      'kzbz', 'wzzt', 'wzmc', 'gjybdm', 'py', 'lb', 'zxqds', 'zxdwmc',
      'gg', 'brand', 'sccj', 'sflkc', 'sffy', 'sfgt',
    ]);
    const whView = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/WarehouseManage/Views/Warehouse/WarehouseProductQuery.cshtml',
    );
    for (const k of keys(WAREHOUSE_PRODUCT_COLUMNS)) {
      expect(whView).toMatch(new RegExp(`name: '${k}'`));
    }
    expect(whView).toContain('cellvalue === "1" ? "Bình thường" : "Kiểm soát"');
    expect(whView).toContain('cellvalue === "1" ? "Có thể dùng" : "Không hiệu lực"');
    expect(WAREHOUSE_PRODUCT_COLUMNS[0].format).toEqual(
      { '1': 'Bình thường', '0': 'Kiểm soát' },
    );
    expect(WAREHOUSE_PRODUCT_COLUMNS[1].format).toEqual(
      { '1': 'Có thể dùng', '0': 'Không hiệu lực' },
    );

    expect(keys(SUPPLIER_CONTACT_COLUMNS)).toEqual(
      ['contactName', 'duties', 'phone', 'telphone', 'email'],
    );
    const supView = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/SupplierManage/Views/Supplier/Form.cshtml',
    );
    for (const k of keys(SUPPLIER_CONTACT_COLUMNS)) {
      expect(supView).toMatch(new RegExp(`name: '${k}'`));
    }

    // dot-1620: panel sang ProductUnitList (rel entity unit/zhyz
    // như GetProductUnitGridJson gốc) để sửa/xóa theo Id.
    expect(keys(PRODUCT_UNIT_COLUMNS)).toEqual(['unit', 'zhyz']);
    const svc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Product/WzProductDmnService.cs',
    );
    expect(svc).toContain('SELECT DISTINCT rpu.unitId, dw.name dwmc, rpu.zhyz, rpu.productId');

    for (const cols of [WAREHOUSE_PRODUCT_COLUMNS, SUPPLIER_CONTACT_COLUMNS, PRODUCT_UNIT_COLUMNS]) {
      for (const hidden of ['Id', 'OrganizeId', 'supplierId', 'unitId', 'productId', 'lsj', 'zt', 'CreatorCode']) {
        expect(keys(cols)).not.toContain(hidden);
      }
    }
    // Wiring detailColumns; action/detailParam giữ nguyên.
    expect(read('src/app/kho-hang/page.tsx')).toContain(
      "detailAction: 'WarehouseProducts', detailParam: 'warehouseId', detailColumns: WAREHOUSE_PRODUCT_COLUMNS,",
    );
    expect(read('src/app/nha-cung-cap/page.tsx')).toContain(
      "detailAction: 'SupplierContacts', detailParam: 'id', detailColumns: SUPPLIER_CONTACT_COLUMNS,",
    );
    expect(read('src/app/vat-tu/page.tsx')).toContain(
      "detailAction: 'ProductUnitList', detailParam: 'productId', detailColumns: PRODUCT_UNIT_COLUMNS,",
    );
  });

  it('filter lb/kzbz/wzzt/xslkc tồn-kho/hết-hạn đúng form + mặc định gốc', () => {
    expect(STORAGE_KZBZ_OPTIONS).toEqual([
      { value: '1', label: 'Bình thường' },
      { value: '0', label: 'Kiểm soát' },
    ]);
    expect(STORAGE_WZZT_OPTIONS).toEqual([
      { value: '1', label: 'Hiệu lực' },
      { value: '0', label: 'Không hiệu lực' },
    ]);
    expect(STORAGE_XSLKC_OPTIONS).toEqual([
      { value: '1', label: 'Có' },
      { value: '0', label: 'Không' },
    ]);
    // Simulation: TypeTree phẳng id/text/parentId -> option lb.
    expect(mapHerpSelectOptions(
      [
        { id: 'lb-1', text: 'Loại A', parentId: null },
        { id: 'lb-2', text: 'Loại B', parentId: 'lb-1' },
        { id: 'lb-1', text: 'Trùng', parentId: null },
      ],
      'id', 'text',
    )).toEqual([
      { value: 'lb-1', label: 'Loại A' },
      { value: 'lb-2', label: 'Loại B' },
    ]);
    const api = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs',
    );
    expect(api).toContain('[Route("TypeTree")]');
    const storageSvc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/StorageManageDmnService.cs',
    );
    expect(storageSvc).toContain('AND (wz.typeId=@lbId OR \'\'=@lbId)');
    expect(storageSvc).toContain('AND (rpw.zt=@kzbz OR \'\'=@kzbz)');
    expect(storageSvc).toContain('AND (wz.zt=@wzzt OR \'\'=@wzzt)');

    const lb = "{ name: 'lb', label: 'Loại', type: 'select', optionsAction: 'TypeTree', optionsValueKey: 'id', optionsTextKey: 'text' }";
    const ton = read('src/app/kho/ton-kho/page.tsx');
    expect(ton).toContain(lb);
    // Tồn-kho gốc: kzbz/wzzt Tất cả ('' không gửi), xslkc mặc định 1.
    expect(ton).toContain(
      "{ name: 'kzbz', label: 'Trạng thái sử dụng', type: 'select', options: STORAGE_KZBZ_OPTIONS }",
    );
    expect(ton).toContain(
      "{ name: 'wzzt', label: 'Trạng thái vật tư', type: 'select', options: STORAGE_WZZT_OPTIONS }",
    );
    expect(ton).toContain(
      "{ name: 'xslkc', label: 'Hiển thị tồn kho bằng 0', type: 'select', defaultValue: '1', options: STORAGE_XSLKC_OPTIONS, optionsNoEmpty: true }",
    );
    // mxyx/ygq dot-1560 giữ nguyên.
    expect(ton).toContain("name: 'ygq', label: 'Đã hết hạn', type: 'checkbox', defaultValue: ygq ? 'true' : 'false', checkedValue: 'true', uncheckedValue: 'false'");
    expect(ton).toContain("name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false'");

    const het = read('src/app/kho/het-han/page.tsx');
    expect(het).toContain(lb);
    // Hết-hạn gốc: kzbz/wzzt selected=1, xslkc selected=0.
    expect(het).toContain(
      "{ name: 'kzbz', label: 'Trạng thái sử dụng', type: 'select', defaultValue: '1', options: STORAGE_KZBZ_OPTIONS }",
    );
    expect(het).toContain(
      "{ name: 'wzzt', label: 'Trạng thái vật tư', type: 'select', defaultValue: '1', options: STORAGE_WZZT_OPTIONS }",
    );
    expect(het).toContain(
      "{ name: 'xslkc', label: 'Hiển thị tồn kho bằng 0', type: 'select', defaultValue: '0', options: STORAGE_XSLKC_OPTIONS, optionsNoEmpty: true }",
    );
    const hetView = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/ExpiredStorageQuery.cshtml',
    );
    expect(hetView).toContain('<option value="1" selected>Bình thường</option>');
    expect(hetView).toContain('<option value="1" selected>Hiệu lực</option>');
    expect(hetView).toContain('<option value="0" selected>Không</option>');
  });

  it('zt/crkbz formatter gốc ở lưới inline; productCode không mở lại', () => {
    expect(ZT_LABELS).toEqual({ '1': 'Hiệu lực', '0': 'Không hiệu lực' });
    expect(CRKBZ_LABELS).toEqual({ '1': 'Xuất kho', '0': 'Nhập kho' });
    const crkfs = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Views/ProductCrkfs/Index.cshtml',
    );
    expect(crkfs).toContain('cellvalue === "1" ? "Xuất kho" : "Nhập kho"');
    for (const p of [
      'src/app/kho-hang/page.tsx',
      'src/app/nha-cung-cap/page.tsx',
      'src/app/vat-tu/page.tsx',
      'src/app/vat-tu/don-vi/page.tsx',
      'src/app/vat-tu/loai/page.tsx',
      'src/app/vat-tu/phuong-thuc/page.tsx',
    ]) {
      expect(read(p)).toContain("{ key: 'zt', label: 'Hiệu lực', format: ZT_LABELS }");
      expect(read(p)).not.toContain("{ key: 'zt', label: 'Trạng thái' }");
    }
    expect(read('src/app/vat-tu/phuong-thuc/page.tsx')).toContain(
      "{ key: 'crkbz', label: 'Cờ xuất/nhập kho', format: CRKBZ_LABELS }",
    );
    // dot-1310 BLOCKED: toolbar ProductCode giữ nguyên, không đổi scope.
    expect(read('src/app/vat-tu/page.tsx')).toContain(
      "toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }]",
    );
  });
});
