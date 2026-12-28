import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2621 review108 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required/cột lưới họ
 * SysAgriInsuranceChargeCategory + SysGlobalConfig (Areas/Sys) +
 * Registor (Areas/AccessManage) — họ chưa audit placeholder nguyên
 * văn trong docs/views-matrix.md (tiếp Application/Combination/
 * ModuleButton/ReportManagement dot-2618, PharmacyWindow dot-2615,
 * clinical dict dot-2612, Items/Product dot-2609, Ward dot-2606).
 * 6 view gốc. Đích Next /thanh-toan/phan-loai-bao-hiem-nong-nghiep,
 * /he-thong/cau-hinh-toan-cuc, /he-thong/dang-ky-truy-cap.
 * Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: SysAgri Form gốc py (Mã đầu chữ) và px
 * (Thứ tự) đều placeholder="" nhưng Next thiếu nên BaseCrudClient
 * mặc định trùng nhãn (placeholder ?? label) — thêm placeholder: ''
 * nguyên văn. SysGlobalConfig/Registor keyword/placeholder/cột đã
 * nguyên văn (dot-2454/2483/2580), khóa lại.
 * Nghiên cứu app tương tự: OpenMRS/Bahmni concept/insurance-category
 * admin, OpenEMR/GNU Health global-config + access-registration
 * admin — nhãn rõ, placeholder gợi ý phân biệt nhãn, cột lưới chỉ
 * field lưới hiện gốc (khóa chính hidden không dựng cột). Senior
 * UI/UX tự approve: placeholder/keyword nguyên văn gốc, không
 * trùng nhãn; required fail-closed giữ nguyên; không flow ghi mới,
 * không sửa BaseCrudClient/base-bff dùng chung.
 * Residual: OrganizeId Form Agri gốc không field Next riêng (BFF/API
 * ép org phiên); lưới Agri gốc px trước mzzybz + px trùng cuối lưới,
 * Next một mảng field chung form/lưới giữ thứ tự Form gốc
 * (mzzybz trước px, không cột px trùng); nhãn Trạng thái/Hiệu lực
 * gộp một nhãn Next; AuthToken Registor không mở (an toàn, dot-2483).
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const VIEWS = [
  'Views/SysAgriInsuranceChargeCategory/Index.cshtml',
  'Views/SysAgriInsuranceChargeCategory/Form.cshtml',
  'Areas/Sys/Views/SysGlobalConfig/Index.cshtml',
  'Areas/Sys/Views/SysGlobalConfig/Form.cshtml',
  'Areas/AccessManage/Views/Registor/Index.cshtml',
  'Areas/AccessManage/Views/Registor/Form.cshtml',
];

const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
const gridCols = (s: string) =>
  [...s.matchAll(/label:\s*['"]([^'"]+)['"],\s*name:\s*['"]([^'"]+)['"]/g)].map(
    (m) => `${m[2]}:${m[1]}`,
  );

const agriPage = src(
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/page.tsx',
);
const globalPage = src('src/app/he-thong/cau-hinh-toan-cuc/page.tsx');
const registorPage = src('src/app/he-thong/dang-ky-truy-cap/page.tsx');
const crud = src('src/components/BaseCrudClient.tsx');

describe('dot-2621 review108 X-02 Agri/GlobalConfig/Registor views-fields', () => {
  it('6 view gốc tồn tại', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
  });

  it('BaseCrudClient mặc định placeholder trùng nhãn nên placeholder rỗng phải khai rõ', () => {
    expect(crud).toContain('placeholder={f.placeholder ?? f.label}');
  });

  it('SysAgri Index/Form: keyword/cột/placeholder gốc = Next (py/px rỗng dot-2621)', () => {
    const index = view(VIEWS[0]);
    const form = view(VIEWS[1]);
    expect(placeholders(index)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      '',
      '',
    ]);
    expect(gridCols(index)).toEqual([
      'dlId:Khóa chính',
      'dlmc:Tên',
      'dlCode:Mã',
      'py:Mã đầu chữ',
      'px:Thứ tự',
      'mzzybz:Cờ ngoại trú/nội trú',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);
    expect(index).toContain('name: "dlId", hidden: true');
    expect(form).toContain('id="py" name="py" type="text" class="form-control required" placeholder=""');
    expect(form).toContain('id="px" name="px" type="text" class="form-control" placeholder=""');
    expect(agriPage).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(agriPage).toContain(
      "{ name: 'dlmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(agriPage).toContain(
      "{ name: 'dlCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
    );
    expect(agriPage).toContain(
      "{ name: 'py', label: 'Mã đầu chữ', required: true, placeholder: '' }",
    );
    expect(agriPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
    expect(agriPage).toContain("label: 'Cờ ngoại trú/nội trú'");
    expect(agriPage).toContain("{ value: '0', label: 'Chung' }");
    expect(agriPage).toContain("{ value: '1', label: 'Ngoại trú' }");
    expect(agriPage).toContain("{ value: '2', label: 'Nội trú' }");
    expect(agriPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
  });

  it('SysGlobalConfig Index/Form: keyword/cột/placeholder gốc = Next', () => {
    const index = view(VIEWS[2]);
    const form = view(VIEWS[3]);
    expect(placeholders(index)).toEqual(['Tên/Mã']);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      'Vui lòng nhập giá trị',
      '',
      '',
    ]);
    expect(gridCols(index)).toEqual([
      'Id:Khóa chính',
      'Name:Tên',
      'Code:Mã',
      'Value:Giá trị',
      'Memo:Mô tả',
      'px:Thứ tự',
      'zt:Hiệu lực',
      'CreateTime:Thời gian tạo',
      'LastModifyTime:Thời gian sửa cuối',
    ]);
    expect(globalPage).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(globalPage).toContain(
      "{ name: 'Value', label: 'Giá trị', required: true, placeholder: 'Vui lòng nhập giá trị' }",
    );
    expect(globalPage).toContain(
      "{ name: 'Memo', label: 'Mô tả', placeholder: '' }",
    );
    expect(globalPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
  });

  it('Registor Index/Form: keyword/cột/placeholder gốc = Next, AuthToken không mở', () => {
    const index = view(VIEWS[4]);
    const form = view(VIEWS[5]);
    expect(placeholders(index)).toEqual(['Tên/Mã']);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      '',
      '',
      '',
      '',
    ]);
    expect(gridCols(index)).toEqual([
      'Id:Khóa chính',
      'RegName:Tên',
      'RegCode:Mã',
      'AuthorizedLev:Cấp quyền',
      'AuthorizedPeriod:Thời hạn ủy quyền',
      'Memo:Ghi chú',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);
    expect(form).toContain('id="AuthToken"');
    expect(registorPage).toContain("keywordPlaceholder: 'Tên/Mã'");
    expect(registorPage).toContain(
      "{ name: 'py', label: 'Mã đầu chữ', required: true, hideInTable: true, placeholder: '' }",
    );
    expect(registorPage).toContain(
      "{ name: 'Memo', label: 'Ghi chú', hideInTable: true, placeholder: '' }",
    );
    expect(registorPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }",
    );
    expect(registorPage).not.toContain("name: 'AuthToken'");
  });
});
