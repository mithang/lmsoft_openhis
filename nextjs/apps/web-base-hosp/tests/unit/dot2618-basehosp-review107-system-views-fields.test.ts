import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2618 review107 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required/cột lưới họ Application/Combination
 * (Areas/Sys) + ModuleButton + ReportManagement — họ quản trị hệ
 * thống chưa audit placeholder nguyên văn (tiếp Staff dot-2560,
 * Department/Organize dot-2563, Role/User dot-2565, Duty/Module
 * dot-2567, PharmacyDrugStorage dot-2570, Charge dot-2573,
 * Medicine dot-2576, ProductManage dot-2600, Ward dot-2606,
 * Items/Product dot-2609, clinical dict dot-2612, PharmacyWindow
 * dot-2615). 13 view gốc. Đích Next /to-chuc/ung-dung,
 * /to-chuc/to-hop, /to-chuc/nut-chuc-nang, /he-thong/bao-cao.
 * Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: Application Form gốc Name/Host đều
 * placeholder="" nhưng Next thiếu nên BaseCrudClient mặc định
 * trùng nhãn (placeholder ?? label) — thêm placeholder: '' nguyên
 * văn. Combination hint/keyword, ModuleButton Form, ReportManagement
 * keyword/Form đã nguyên văn (dot-2391/2400/2401), khóa lại.
 * Nghiên cứu app tương tự: OpenMRS/Bahmni admin app registry +
 * concept mapping, OpenEMR/GNU Health report/button admin — nhãn
 * rõ, placeholder gợi ý phân biệt nhãn, cột lưới chỉ field lưới
 * hiện gốc. Senior UI/UX tự approve: placeholder/keyword nguyên
 * văn gốc, không trùng nhãn; required fail-closed giữ nguyên;
 * không flow ghi mới, không sửa BaseCrudClient/base-bff dùng chung.
 * Residual ghi docs/views-matrix.md mục họ này.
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
  'Areas/Sys/Views/Application/Index.cshtml',
  'Areas/Sys/Views/Application/Form.cshtml',
  'Areas/Sys/Views/Application/Organizes.cshtml',
  'Areas/Sys/Views/Combination/Index.cshtml',
  'Areas/Sys/Views/Combination/materialIndex.cshtml',
  'Areas/Sys/Views/Combination/projectIndex.cshtml',
  'Areas/Sys/Views/Combination/CatalogComparison.cshtml',
  'Views/ModuleButton/Index.cshtml',
  'Views/ModuleButton/Form.cshtml',
  'Views/ModuleButton/Organizes.cshtml',
  'Views/ReportManagement/Index.cshtml',
  'Views/ReportManagement/Form.cshtml',
  'Views/ReportManagement/MianForm.cshtml',
];

const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
const gridCols = (s: string) =>
  [...s.matchAll(/label:\s*['"]([^'"]+)['"],\s*name:\s*['"]([^'"]+)['"]/g)].map(
    (m) => `${m[2]}:${m[1]}`,
  );

const appPage = src('src/app/to-chuc/ung-dung/page.tsx');
const combConfig = src('src/app/to-chuc/to-hop/combination-config.ts');
const combClient = src('src/app/to-chuc/to-hop/CombinationClient.tsx');
const mbClient = src('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
const reportClient = src('src/app/he-thong/bao-cao/ReportClient.tsx');
const crud = src('src/components/BaseCrudClient.tsx');

describe('dot-2618 review107 X-02 Application/Combination/ModuleButton/ReportManagement views-fields', () => {
  it('13 view gốc tồn tại + matrix ghi họ review107', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ Application/Combination/ModuleButton/ReportManagement (review107, dot-2618)',
    );
  });

  it('Application Index/Form: cột + placeholder rỗng gốc = Next', () => {
    const idx = view('Areas/Sys/Views/Application/Index.cshtml');
    // Index gốc không ô keyword (btn_search tham chiếu #txt_keyword
    // không tồn tại) — Next hideKeyword đúng gốc.
    expect(idx).not.toContain('id="txt_keyword"');
    expect(gridCols(idx)).toEqual([
      'Id:Khóa chính',
      'Name:Tên',
      'zt:Hiệu lực',
      'CreateTime:Thời gian tạo',
      'LastModifyTime:Thời gian sửa cuối',
    ]);
    const form = view('Areas/Sys/Views/Application/Form.cshtml');
    expect(placeholders(form)).toEqual(['', '']);
    expect(form).toContain('id="Name" name="Name" type="text" class="form-control required" placeholder=""');
    expect(form).toContain('id="Host" name="Host" type="text" class="form-control required" placeholder=""');
    expect(form).toContain('id="zt" name="zt" type="checkbox" checked="checked"');
    // Next: placeholder rỗng nguyên văn, không trùng nhãn mặc định.
    expect(crud).toContain('placeholder={f.placeholder ?? f.label}');
    expect(appPage).toContain('hideKeyword: true');
    expect(appPage).toContain("{ name: 'Name', label: 'Tên', required: true, placeholder: '' }");
    expect(appPage).toContain("{ name: 'Host', label: 'Url', required: true, hideInTable: true, placeholder: '' }");
    expect(appPage).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    const org = view('Areas/Sys/Views/Application/Organizes.cshtml');
    expect(org).toContain('Ủy quyền tất cả');
    expect(org).toContain('Hủy tất cả');
    expect(placeholders(org)).toEqual([]);
  });

  it('Combination 4 view: keyword/hint BHYT gốc = config Next', () => {
    expect(placeholders(view('Areas/Sys/Views/Combination/Index.cshtml'))).toEqual([
      'Tên thuốc',
      'Tên thuốc BHYT',
      'Số phê duyệt BHYT',
      'Doanh nghiệp sản xuất BHYT',
      'Mã thuốc', // trong @* *@ comment gốc, Next không dựng lại
    ]);
    expect(placeholders(view('Areas/Sys/Views/Combination/materialIndex.cshtml'))).toEqual([
      'Tên vật tư',
      'Tên vật tư BHYT',
      'Số đăng ký BHYT',
      'Doanh nghiệp vật tư BHYT',
      'Mã vật tư tiêu hao',
    ]);
    expect(placeholders(view('Areas/Sys/Views/Combination/projectIndex.cshtml'))).toEqual([
      'Tên hạng mục',
      'Tên hạng mục BHYT',
      'Số đăng ký BHYT',
      'Doanh nghiệp vật tư BHYT',
      'Mã hạng mục',
    ]);
    expect(placeholders(view('Areas/Sys/Views/Combination/CatalogComparison.cshtml'))).toEqual([
      'Tên',
      'Tên thuốc BHYT',
      'Số phê duyệt BHYT',
      'Doanh nghiệp sản xuất BHYT',
    ]);
    for (const hint of [
      "keywordHint: 'Tên thuốc'",
      "gjybdmHint: 'Tên thuốc BHYT'",
      "pzwhLabel: 'Số phê duyệt BHYT'",
      "ypmcLabel: 'Doanh nghiệp sản xuất BHYT'",
      "keywordHint: 'Tên vật tư'",
      "gjybdmHint: 'Tên vật tư BHYT'",
      "pzwhLabel: 'Số đăng ký BHYT'",
      "ypmcLabel: 'Doanh nghiệp vật tư BHYT'",
      "keywordHint: 'Tên hạng mục'",
      "gjybdmHint: 'Tên hạng mục BHYT'",
      "keywordHint: 'Tên'",
    ]) {
      expect(combConfig).toContain(hint);
    }
    expect(combClient).toContain('placeholder={tab.keywordHint}');
    expect(combClient).toContain('placeholder={tab.gjybdmHint}');
    expect(combClient).toContain('placeholder={tab.pzwhLabel}');
    expect(combClient).toContain('placeholder={tab.ypmcLabel}');
  });

  it('ModuleButton Index/Form: cột + placeholder gốc = Next', () => {
    const form = view('Views/ModuleButton/Form.cshtml');
    expect(placeholders(form)).toEqual(['Vui lòng nhập tên', 'Vui lòng nhập mã']);
    // UrlAddress/px/Description gốc không placeholder.
    expect(form).toContain('id="UrlAddress" name="UrlAddress" type="text" class="form-control" />');
    expect(form).toContain('id="px" name="px" type="text" class="form-control" />');
    expect(form).toContain('id="zt" name="zt" type="checkbox" checked="checked"');
    const idx = view('Views/ModuleButton/Index.cshtml');
    expect(gridCols(idx).slice(0, 6)).toEqual([
      'Id:Khóa chính',
      'Name:Tên',
      'UrlAddress:Kết nối',
      'Code:Mã',
      'IsOpenToOrg:Có mở không',
      'Description:Giới thiệu',
    ]);
    expect(mbClient).toContain('placeholder="Vui lòng nhập tên"');
    expect(mbClient).toContain('placeholder="Vui lòng nhập mã"');
    expect(placeholders(mbClient)).toEqual(['Vui lòng nhập tên', 'Vui lòng nhập mã']);
  });

  it('ReportManagement Index/Form/MianForm: keyword + placeholder gốc = Next', () => {
    expect(placeholders(view('Views/ReportManagement/Index.cshtml'))).toEqual(['Tên báo cáo']);
    expect(placeholders(view('Views/ReportManagement/Form.cshtml'))).toEqual(['Vui lòng nhập tên']);
    // MianForm gốc không placeholder nào.
    expect(placeholders(view('Views/ReportManagement/MianForm.cshtml'))).toEqual([]);
    expect(reportClient).toContain('placeholder="Tên báo cáo"');
    expect(placeholders(reportClient)).toEqual([
      'Tên báo cáo',
      'Vui lòng nhập tên',
      'Vui lòng nhập tên',
    ]);
  });
});
