import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2600 review101 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required họ ProductManage chưa audit (tiếp
 * Staff dot-2560, Department/Organize dot-2563, Role/User
 * dot-2565, Duty/Module dot-2567, PharmacyDrugStorage dot-2570,
 * Charge dot-2573, Medicine dot-2576). 6 view gốc thật
 * Areas/ProductManage: ProductCrkfs/ProductType/ProductUnit
 * Index+Form (A414-A421). Đích Next /san-pham/phuong-thuc-nhap-xuat,
 * loai-san-pham, don-vi-san-pham. Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: 3 trang thiếu placeholder form nên
 * BaseCrudClient mặc định trùng nhãn (placeholder ?? label), trong
 * khi gốc: crkfsmc/name(ProductType)/name(ProductUnit) "Vui lòng
 * nhập tên", px "Vui lòng nhập thứ tự", remark (Type/Unit) không
 * thuộc tính placeholder. Keyword Index cả 3 "Tên" đã đúng từ trước.
 * Nghiên cứu app tương tự: OpenMRS/Bahmni inventory + Odoo
 * Inventory (danh mục vật tư/đơn vị tính: nhãn rõ, placeholder là
 * gợi ý hành động phân biệt nhãn, required nhất quán) — senior tự
 * approve: placeholder/keyword nguyên văn gốc, không trùng nhãn;
 * nhãn rõ nghĩa đã khóa cũ giữ nguyên; required fail-closed giữ
 * nguyên; không thêm flow ghi mới, không sửa BaseCrudClient/
 * base-bff dùng chung.
 * Residual ghi docs/views-matrix.md mục ProductManage: nhãn lưới
 * lệch nhãn Form (Cờ xuất/nhập kho vs Cờ, Đơn vị vs Tên loại/Tên
 * đơn vị), title Index Type/Unit gốc cùng "Bảo trì đơn vị vật tư",
 * px hiện cột bảng Next dù grid gốc không có, thông điệp validate
 * gốc thuộc tầng BFF/submit (slice khác).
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
  'Areas/ProductManage/Views/ProductCrkfs/Index.cshtml',
  'Areas/ProductManage/Views/ProductCrkfs/Form.cshtml',
  'Areas/ProductManage/Views/ProductType/Index.cshtml',
  'Areas/ProductManage/Views/ProductType/Form.cshtml',
  'Areas/ProductManage/Views/ProductUnit/Index.cshtml',
  'Areas/ProductManage/Views/ProductUnit/Form.cshtml',
];

function formLabels(cshtml: string): string[] {
  return [...cshtml.matchAll(/class="[^"]*formTitle[^"]*"[^>]*>([\s\S]*?)<\/(?:th|td)>/g)].map(
    (m) =>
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
  return [...cshtml.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
}

describe('dot2600 X-02 họ ProductManage views fields', () => {
  it('6 view gốc tồn tại và matrix có mục X-02 họ ProductManage', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain('## X-02 họ ProductManage (review101, dot-2600)');
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Areas/', ''));
    }
  });

  it('ProductCrkfs: Index keyword/cột + Form nhãn/placeholder/required khớp phuong-thuc-nhap-xuat', () => {
    const index = view(VIEWS[0]);
    expect(index).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Tên"',
    );
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Tên phương thức nhập/xuất', 'Cờ xuất/nhập kho',
      'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối', 'OrganizeId',
    ]);
    const form = view(VIEWS[1]);
    expect(formLabels(form)).toEqual(['Cờ', 'Tên phương thức', 'Tùy chọn']);
    expect(placeholders(form)).toEqual(['Vui lòng nhập tên']);
    expect(form).toMatch(
      /id="crkfsmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toContain('<option value="0">Nhập kho</option>');
    expect(form).toContain('<option value="1">Xuất kho</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    expect(form).toContain('"Tên phương thức nhập/xuất là bắt buộc"');

    const p = src('src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên'");
    expect(p).toContain(
      "name: 'crkfsmc', label: 'Tên phương thức', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0'",
    );
    expect(p).toContain("{ value: '0', label: 'Nhập kho' }");
    expect(p).toContain("{ value: '1', label: 'Xuất kho' }");
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('ProductType: Index keyword/cột + Form nhãn/placeholder/required khớp loai-san-pham', () => {
    const index = view(VIEWS[2]);
    expect(index).toContain('placeholder="Tên"');
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Đơn vị', 'Ghi chú', 'Hiệu lực', 'Người tạo',
      'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'OrganizeId',
    ]);
    const form = view(VIEWS[3]);
    expect(formLabels(form)).toEqual([
      'Cấp trên', 'Tên loại', 'Ghi chú', 'Thứ tự', 'Tùy chọn',
    ]);
    // Chỉ 2 placeholder trong form gốc; remark không thuộc tính.
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập thứ tự',
    ]);
    expect(form).toMatch(
      /id="name"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(/<input id="remark" name="remark" type="text" class="form-control" \/>/);
    expect(form).toMatch(
      /id="px"[^>]*class="form-control" placeholder="Vui lòng nhập thứ tự"/,
    );
    expect(form).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    expect(form).toContain('"Tên loại là bắt buộc"');

    const p = src('src/app/san-pham/loai-san-pham/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên'");
    expect(p).toContain(
      "name: 'name', label: 'Tên loại', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain("name: 'remark', label: 'Ghi chú', placeholder: ''");
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: 'Vui lòng nhập thứ tự'",
    );
    expect(p).toContain(
      "name: 'parentId', label: 'Cấp trên', type: 'select', optionsAction: 'ProductType_GetPatientTreeSelectJson', hideInTable: true",
    );
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('ProductUnit: Index keyword/cột + Form nhãn/placeholder/required khớp don-vi-san-pham', () => {
    const index = view(VIEWS[4]);
    expect(index).toContain('placeholder="Tên"');
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Đơn vị', 'Ghi chú', 'Hiệu lực', 'Người tạo',
      'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối', 'OrganizeId',
    ]);
    const form = view(VIEWS[5]);
    expect(formLabels(form)).toEqual(['Tên đơn vị', 'Ghi chú', 'Tùy chọn']);
    expect(placeholders(form)).toEqual(['Vui lòng nhập tên']);
    expect(form).toMatch(
      /id="name"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(/<input id="remark" name="remark" type="text" class="form-control" \/>/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);
    expect(form).toContain('"Tên đơn vị là bắt buộc"');

    const p = src('src/app/san-pham/don-vi-san-pham/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên'");
    expect(p).toContain(
      "name: 'name', label: 'Tên đơn vị', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain("name: 'remark', label: 'Ghi chú', placeholder: ''");
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });
});
