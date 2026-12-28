import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2609 review104 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required/cột lưới họ ItemsData/ItemsType/
 * MedicineSupplier/ProductCrkfs/ProductType/ProductUnit (tiếp
 * Staff dot-2560, Department/Organize dot-2563, Role/User
 * dot-2565, Duty/Module dot-2567, PharmacyDrugStorage dot-2570,
 * Charge dot-2573, Medicine dot-2576, ProductManage dot-2600,
 * Ward dot-2606). 12 view thật + 4 view Areas/Sys song song
 * (Views/ItemsData, Views/ItemsType, Views/MedicineSupplier,
 * Areas/ProductManage ProductCrkfs/ProductType/ProductUnit,
 * Areas/Sys ItemsData/ItemsType Index+Form). Đích Next /tu-dien
 * (ItemsDataByType), /tu-dien/loai-tu-dien,
 * /du-lieu-co-ban/nha-cung-cap-thuoc, /san-pham/*. Quét .cshtml
 * thật + source Next.
 *
 * Lệch thật sửa ở dot này: ItemsData/ItemsType thiếu placeholder
 * form nên BaseCrudClient mặc định trùng nhãn (placeholder ??
 * label), trong khi gốc Name/Code "Vui lòng nhập tên/mã" +
 * px/Description không thuộc tính placeholder (ParentId ItemsData
 * superset rỗng); ProductType px hiện cột lưới mà treeGrid Index
 * gốc không có cột px -> hideInTable (vẫn form/payload, gỡ
 * residual review101). MedicineSupplier (dot-2471) +
 * ProductCrkfs/ProductUnit (dot-2600) placeholder đã nguyên văn,
 * khóa lại. Views/ItemsType/Form gốc là stub rỗng — form thật ở
 * Areas/Sys. Nghiên cứu app tương tự: OpenMRS/Bahmni concept
 * dictionary + supplier/inventory catalog, Odoo Inventory/
 * Contacts (nhãn rõ, placeholder là gợi ý hành động phân biệt
 * nhãn, required nhất quán, cột lưới chỉ field lưới gốc) —
 * senior tự approve: placeholder/keyword nguyên văn gốc, không
 * trùng nhãn; nhãn rõ nghĩa đã khóa cũ giữ nguyên; required
 * fail-closed giữ nguyên; không thêm flow ghi mới, không sửa
 * BaseCrudClient/base-bff dùng chung.
 * Residual ghi docs/views-matrix.md mục họ này: OrganizeId org
 * phiên ép; ItemId/ParentId ItemsData superset dot-1436/1441;
 * thứ tự/nhãn một fields[] lệch form/lưới gốc; khối đọc
 * SysDictionary/SupplierSearch superset; mã tự sinh
 * GetNewFieldUniqueValue gysCode + py toShouPin chờ quyết định.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const matrix = src('docs/views-matrix.md');

const VIEWS = [
  'Views/ItemsData/Index.cshtml',
  'Views/ItemsData/Form.cshtml',
  'Areas/Sys/Views/ItemsData/Index.cshtml',
  'Areas/Sys/Views/ItemsData/Form.cshtml',
  'Views/ItemsType/Index.cshtml',
  'Views/ItemsType/Form.cshtml',
  'Areas/Sys/Views/ItemsType/Index.cshtml',
  'Areas/Sys/Views/ItemsType/Form.cshtml',
  'Views/MedicineSupplier/Index.cshtml',
  'Views/MedicineSupplier/Form.cshtml',
  'Areas/ProductManage/Views/ProductCrkfs/Index.cshtml',
  'Areas/ProductManage/Views/ProductCrkfs/Form.cshtml',
  'Areas/ProductManage/Views/ProductType/Index.cshtml',
  'Areas/ProductManage/Views/ProductType/Form.cshtml',
  'Areas/ProductManage/Views/ProductUnit/Index.cshtml',
  'Areas/ProductManage/Views/ProductUnit/Form.cshtml',
];

function stripRazorComments(cshtml: string): string {
  return cshtml.replace(/@\*[\s\S]*?\*@/g, '');
}

function formLabels(cshtml: string): string[] {
  return [
    ...stripRazorComments(cshtml).matchAll(
      /class="[^"]*formTitle[^"]*"[^>]*>([\s\S]*?)<\/(?:th|td)>/g,
    ),
  ].map((m) =>
    m[1]
      .replace(/<[^>]+>/g, '')
      .replace(/\*/g, '')
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/:$/, ''),
  );
}

function gridCols(cshtml: string): string[] {
  return [...cshtml.matchAll(/label: ['"]([^'"]+)['"]/g)].map((m) => m[1]);
}

function placeholders(cshtml: string): string[] {
  return [...stripRazorComments(cshtml).matchAll(/placeholder="([^"]*)"/g)].map(
    (m) => m[1],
  );
}

describe('dot2609 X-02 họ Items/Product views fields', () => {
  it('16 view gốc tồn tại và matrix có mục X-02 họ này', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ ItemsData/ItemsType/MedicineSupplier/ProductCrkfs/ProductType/ProductUnit (review104, dot-2609)',
    );
    for (const v of VIEWS) expect(matrix, v).toContain(v);
  });

  it('ItemsData: Index keyword/cột + Form nhãn/placeholder/required khớp ItemsDataByType', () => {
    const index = view(VIEWS[0]);
    expect(placeholders(index)).toEqual(['Tên/Mã']);
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Cho phép sửa', 'Ghi chú', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
      'Thứ tự',
    ]);
    const form = view(VIEWS[1]);
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Tên', 'Mã', 'Thứ tự', 'Tùy chọn', 'Ghi chú',
    ]);
    // px không thuộc tính placeholder, Description textarea cũng vậy.
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập mã',
    ]);
    expect(form).toMatch(
      /id="Name"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="Code"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/<input id="px" name="px" type="text" class="form-control" \/>/);
    expect(form).toMatch(/<textarea id="Description" name="Description" class="form-control"/);
    expect(form).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    // Bản Areas/Sys song song: cột rút gọn, Form không Tổ chức.
    expect(gridCols(view(VIEWS[2]))).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Thứ tự', 'Ghi chú', 'Hiệu lực',
      'Thời gian tạo', 'Thời gian sửa cuối',
    ]);
    expect(formLabels(view(VIEWS[3]))).toEqual([
      'Tên', 'Mã', 'Thứ tự', 'Tùy chọn', 'Ghi chú',
    ]);

    const p = src('src/components/ItemsDataByType.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(p).toContain(
      "{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(p).toContain(
      "{ name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
    );
    expect(p).toContain(
      "{ name: 'ParentId', label: 'Mục cha', placeholder: '', hideInTable: true }",
    );
    expect(p).toContain(
      "{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }",
    );
    expect(p).toContain(
      "{ name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }",
    );
    expect(p).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
    expect(p).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('ItemsType: root Form stub rỗng, Areas/Sys Form thật khớp loai-tu-dien', () => {
    expect(placeholders(view(VIEWS[4]))).toEqual(['Tên/Mã']);
    expect(gridCols(view(VIEWS[4]))).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Ghi chú', 'Thứ tự', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
    ]);
    // Views/ItemsType/Form gốc stub: không field/placeholder nào.
    const stub = view(VIEWS[5]);
    expect(formLabels(stub)).toEqual([]);
    expect(placeholders(stub)).toEqual([]);
    expect(stub).not.toContain('<form');
    expect(gridCols(view(VIEWS[6]))).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Thứ tự', 'Ghi chú', 'Hiệu lực',
      'Thời gian tạo', 'Thời gian sửa cuối',
    ]);
    const form = view(VIEWS[7]);
    expect(formLabels(form)).toEqual([
      'Cấp trên', 'Tên', 'Mã', 'Thứ tự', 'Tùy chọn', 'Ghi chú',
    ]);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập mã',
    ]);
    expect(form).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/tu-dien/loai-tu-dien/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(p).toContain(
      "{ name: 'ParentId', label: 'Cấp trên', type: 'select', optionsAction: 'ItemsType_GetTreeSelectJson', hideInTable: true }",
    );
    expect(p).toContain(
      "{ name: 'Name', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(p).toContain(
      "{ name: 'Code', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
    );
    expect(p).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
    expect(p).toContain(
      "{ name: 'Description', label: 'Ghi chú', type: 'textarea', placeholder: '' }",
    );
    expect(p).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('MedicineSupplier: Index keyword/cột + Form placeholder nguyên văn khớp nha-cung-cap-thuoc', () => {
    const index = view(VIEWS[8]);
    expect(placeholders(index)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Mã đầu chữ', 'Địa chỉ liên hệ',
      'Số điện thoại liên hệ', 'Hiệu lực', 'Người tạo', 'Thời gian tạo',
      'Sửa cuối', 'Thời gian sửa cuối', 'Thứ tự',
    ]);
    const form = view(VIEWS[9]);
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Tên', 'Mã', 'Địa chỉ', 'Số điện thoại liên hệ',
      'Mã đầu chữ', 'Thứ tự', 'Tùy chọn', 'Ghi chú',
    ]);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập mã', 'Vui lòng nhập địa chỉ',
      'Vui lòng nhập số điện thoại liên hệ', '', '',
    ]);
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    for (const s of [
      "{ name: 'gysmc', label: 'Tên', placeholder: 'Vui lòng nhập tên', required: true }",
      "{ name: 'gysCode', label: 'Mã', placeholder: 'Vui lòng nhập mã', required: true }",
      "{ name: 'Dz', label: 'Địa chỉ', placeholder: 'Vui lòng nhập địa chỉ', required: true }",
      "{ name: 'Lxdh', label: 'Số điện thoại liên hệ', placeholder: 'Vui lòng nhập số điện thoại liên hệ', required: true }",
      "{ name: 'py', label: 'Mã đầu chữ', placeholder: '', required: true }",
      "{ name: 'px', label: 'Thứ tự', placeholder: '', type: 'number', step: '1' }",
      "{ name: 'Bz', label: 'Ghi chú', placeholder: '', type: 'textarea', hideInTable: true }",
    ]) {
      expect(p).toContain(s);
    }
  });

  it('ProductCrkfs/ProductType/ProductUnit: keyword/cột/form khớp san-pham, px ProductType hideInTable', () => {
    expect(placeholders(view(VIEWS[10]))).toEqual(['Tên']);
    expect(gridCols(view(VIEWS[10]))).toEqual([
      'Khóa chính', 'Tên phương thức nhập/xuất', 'Cờ xuất/nhập kho',
      'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối', 'OrganizeId',
    ]);
    expect(formLabels(view(VIEWS[11]))).toEqual([
      'Cờ', 'Tên phương thức', 'Tùy chọn',
    ]);
    expect(placeholders(view(VIEWS[11]))).toEqual(['Vui lòng nhập tên']);
    const crkfs = src('src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx');
    expect(crkfs).toContain("keywordPlaceholder: 'Tên'");
    expect(crkfs).toContain(
      "{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }",
    );
    expect(crkfs).toContain(
      "{ name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên' }",
    );

    expect(placeholders(view(VIEWS[12]))).toEqual(['Tên']);
    // treeGrid Index gốc không cột px/parentId.
    expect(gridCols(view(VIEWS[12]))).toEqual([
      'Khóa chính', 'Đơn vị', 'Ghi chú', 'Hiệu lực', 'Người tạo',
      'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'OrganizeId',
    ]);
    expect(view(VIEWS[12])).not.toContain("name: 'px'");
    expect(formLabels(view(VIEWS[13]))).toEqual([
      'Cấp trên', 'Tên loại', 'Ghi chú', 'Thứ tự', 'Tùy chọn',
    ]);
    expect(placeholders(view(VIEWS[13]))).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập thứ tự',
    ]);
    const type = src('src/app/san-pham/loai-san-pham/page.tsx');
    expect(type).toContain("keywordPlaceholder: 'Tên'");
    expect(type).toContain(
      "{ name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(type).toContain("{ name: 'remark', label: 'Ghi chú', placeholder: '' }");
    expect(type).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự', hideInTable: true }",
    );

    expect(placeholders(view(VIEWS[14]))).toEqual(['Tên']);
    expect(gridCols(view(VIEWS[14]))).toEqual([
      'Khóa chính', 'Đơn vị', 'Ghi chú', 'Hiệu lực', 'Người tạo',
      'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'OrganizeId',
    ]);
    expect(formLabels(view(VIEWS[15]))).toEqual([
      'Tên đơn vị', 'Ghi chú', 'Tùy chọn',
    ]);
    expect(placeholders(view(VIEWS[15]))).toEqual(['Vui lòng nhập tên']);
    const unit = src('src/app/san-pham/don-vi-san-pham/page.tsx');
    expect(unit).toContain("keywordPlaceholder: 'Tên'");
    expect(unit).toContain(
      "{ name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(unit).toContain("{ name: 'remark', label: 'Ghi chú', placeholder: '' }");
  });
});
