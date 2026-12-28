import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2631 review111 slice2 (X-02): 22 view còn lại của mẫu số
 * con dot-2626/dot-2627 (162/184 đã nêu đích danh; 22 =
 * 16 SHARED + 5 DEAD-AT-ORIGIN + 1 BLOCKED chưa nêu trong mục
 * field-audit). Đối chiếu từng .cshtml gốc với tương đương
 * Next, phân loại + nêu đích danh 22/22 trong
 * docs/views-matrix.md (mục họ Shared/Dead/Blocked) và cập
 * nhật docs/x-coverage-denominators.md thành 184/184 đã nêu,
 * 0 view chưa nêu. X-02 vẫn PARTIAL: promote cần parent xác
 * nhận phạm vi SIGNED-OFF cho DEAD/BLOCKED + tương đương
 * Shell/layout cho SHARED và live-check sau rebuild, worker
 * không tự promote.
 *
 * Kết luận đối chiếu (không sửa src — không defect
 * field/placeholder thật trong 22 view):
 * - 6 _ViewImports giống hệt nhau, chỉ @using/@addTagHelper,
 *   không field; _ViewStart Layout=null. Next: import
 *   React/tsconfig + src/app/layout.tsx (lang="vi", title
 *   "... | Viet HIS", viewport) + Shell (parent giữ).
 * - _Form (87 view dùng) / _Index (72) / _LayoutIndex (2):
 *   khung RenderBody + AntiForgeryToken, lang vi, viewport,
 *   title ViewBag; Next layout/BaseCrudClient/modal, BFF
 *   session thay antiforgery token. _Layout 0 view dùng
 *   (template mặc định, navbar Viet HIS) và
 *   _MiddleButtonsView 0 view dùng — chết ngay trong SHARED.
 * - _BottomButtonsView 1 nơi dùng (AntibioticTypeQuerry
 *   F3 Thêm mới/F4 Sửa/F6 Xóa): Next AntibioticTypeClient có
 *   đủ 3 nút Thêm mới/Sửa/Xóa hai cấp, không tiền tố/phím F
 *   (residual ghi rõ, không dựng phím tắt F3 trình duyệt).
 * - _OrganizeIdDDLToolbarSearchView 30 view dùng: select
 *   OrganizeId không nhãn/placeholder, đổi là tìm lại lưới;
 *   Next ép org theo phiên (không select tổ chức từng trang),
 *   OrganizeLookup là tra cứu cây riêng — residual org-scope.
 * - _crossDomain rỗng có chủ đích (comment), _Form/_Index
 *   include; Next SSO cookie adopt, không iframe shim.
 * - Error.cshtml: "Đã xảy ra sự cố, vui lòng liên hệ quản
 *   trị viên" + Chi tiết ngoại lệ (alert chung); Next
 *   error/global-error "Đã xảy ra lỗi" + Thử lại + digest,
 *   not-found 404, forbidden 403 — không lộ stack.
 * - DEAD: ChargeCategoryBase/Form mồ côi lồng, bản sao
 *   SysCommonChargeCategoryForm (khác OrganizeId đang bật
 *   thay vì comment/org='*'), field/placeholder đã phủ ở
 *   CommonLibraryTabs + /thanh-toan/phan-loai-phi;
 *   DataMedicalInsurance/Index 1 nút "BHYT nông thôn mới"
 *   không handler; Demo controller rỗng, btn_edit không
 *   định nghĩa, Form chỉ Name* placeholder "Vui lòng nhập
 *   tên"; ModuleButton/CloneButton gọi
 *   GetCloneButtonTreeJson/SubmitCloneButton không tồn tại
 *   trong controller gốc. Không redirect legacy cho 3 họ
 *   chết này, không dựng nút giả.
 * - BLOCKED _YibaoCommonView: 2 ActiveX BHYT (Guian/
 *   GuianBase .cab) chỉ GzybBaseInfo/Index include; Next
 *   không ActiveX, residual BHYT ngoài chờ user/vendor.
 * Nghiên cứu app tương tự: OpenMRS/Bahmni + OpenEMR admin —
 * layout/error dùng chung một bề mặt, trang chết/demo không
 * dựng lại, tích hợp bảo hiểm ngoài tách adapter riêng.
 * Senior UI/UX tự approve phân loại trên; residual F-key,
 * org-select từng trang, ActiveX BHYT và phạm vi SIGNED-OFF
 * chờ parent/user, không tự quyết.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const hospWeb = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot',
);
const view = (rel: string) => readFileSync(join(hospWeb, rel), 'utf8');
const src = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const CLASSIFIED: Array<[string, string]> = [
  ['Areas/AccessManage/Views/_ViewImports.cshtml', 'SHARED'],
  ['Areas/PharmacyDrugStorage/Views/_ViewImports.cshtml', 'SHARED'],
  ['Areas/ProductManage/Views/_ViewImports.cshtml', 'SHARED'],
  ['Areas/Settlement/Views/_ViewImports.cshtml', 'SHARED'],
  ['Areas/Sys/Views/_ViewImports.cshtml', 'SHARED'],
  ['Views/CommonLibrary/ChargeCategoryBase/Form.cshtml', 'DEAD-AT-ORIGIN'],
  ['Views/DataMedicalInsurance/Index.cshtml', 'DEAD-AT-ORIGIN'],
  ['Views/Demo/Form.cshtml', 'DEAD-AT-ORIGIN'],
  ['Views/Demo/Index.cshtml', 'DEAD-AT-ORIGIN'],
  ['Views/ModuleButton/CloneButton.cshtml', 'DEAD-AT-ORIGIN'],
  ['Views/Shared/Error.cshtml', 'SHARED'],
  ['Views/Shared/_BottomButtonsView.cshtml', 'SHARED'],
  ['Views/Shared/_Form.cshtml', 'SHARED'],
  ['Views/Shared/_Index.cshtml', 'SHARED'],
  ['Views/Shared/_Layout.cshtml', 'SHARED'],
  ['Views/Shared/_LayoutIndex.cshtml', 'SHARED'],
  ['Views/Shared/_MiddleButtonsView.cshtml', 'SHARED'],
  ['Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml', 'SHARED'],
  ['Views/Shared/_YibaoCommonView.cshtml', 'BLOCKED'],
  ['Views/Shared/_crossDomain.cshtml', 'SHARED'],
  ['Views/_ViewImports.cshtml', 'SHARED'],
  ['Views/_ViewStart.cshtml', 'SHARED'],
];

function walk(dir: string, ext: RegExp): string[] {
  return readdirSync(dir)
    .flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return walk(path, ext);
      return ext.test(name) ? [path] : [];
    })
    .sort();
}

const cshtml = walk(hospWeb, /\.cshtml$/).map((p) => relative(hospWeb, p));
const viewText = new Map(cshtml.map((p) => [p, view(p)]));
/** Số view khác include/dùng partial/layout theo tên. */
const usersOf = (needle: string, self: string) =>
  cshtml.filter((p) => p !== self && viewText.get(p)!.includes(needle));
const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);

describe('dot-2631 review111 X-02 classify 22 SHARED/DEAD/BLOCKED', () => {
  it('22/22 tồn tại, đúng bucket bảng chính và nêu đích danh trong mục field-audit mới + denominators 184/184', () => {
    expect(CLASSIFIED).toHaveLength(22);
    expect(CLASSIFIED.filter(([, b]) => b === 'SHARED')).toHaveLength(16);
    expect(CLASSIFIED.filter(([, b]) => b === 'DEAD-AT-ORIGIN')).toHaveLength(5);
    expect(CLASSIFIED.filter(([, b]) => b === 'BLOCKED')).toHaveLength(1);

    const matrix = src('docs/views-matrix.md');
    const main = matrix.split('## X-02 họ')[0];
    const section = matrix.slice(
      matrix.indexOf('## X-02 họ Shared/Dead/Blocked'),
    );
    expect(section.length).toBeGreaterThan(0);
    for (const [rel, bucket] of CLASSIFIED) {
      expect(existsSync(join(hospWeb, rel)), rel).toBe(true);
      expect(main, rel).toContain(
        `Newtouch.HIS.Base.HOSP.${'Web'}/${rel}\` | ${bucket} |`,
      );
      expect(section, rel).toContain(`\`${rel}\``);
    }
    const denominators = src('docs/x-coverage-denominators.md');
    for (const needle of ['184/184', '22/22', '0 view chưa nêu']) {
      expect(denominators).toContain(needle);
    }
    // Không tự promote: X-02 giữ PARTIAL chờ parent/live.
    expect(section).toContain('không tự promote');
    expect(denominators).toContain('cả bốn vẫn PARTIAL');
  });

  it('SHARED imports/layout: 6 _ViewImports giống hệt không field, _ViewStart Layout=null, _Layout 0 nơi dùng', () => {
    const imports = CLASSIFIED.filter(([r]) =>
      r.endsWith('_ViewImports.cshtml'),
    ).map(([r]) => view(r));
    expect(imports).toHaveLength(6);
    for (const text of imports) {
      expect(text).toBe(imports[0]);
      expect(text).toContain('@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers');
      expect(text).not.toMatch(/<input|<select|placeholder=/);
    }
    expect(view('Views/_ViewStart.cshtml')).toContain('Layout = null;');
    expect(usersOf('Shared/_Layout.cshtml', 'Views/Shared/_Layout.cshtml')).toHaveLength(0);
    expect(view('Views/Shared/_Layout.cshtml')).toContain('Viet HIS');
    const layout = src('src/app/layout.tsx');
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain('Viet HIS');
    expect(layout).toContain("width: 'device-width'");
  });

  it('SHARED khung _Form/_Index/_LayoutIndex + _crossDomain rỗng: RenderBody/antiforgery gốc, Next layout/BaseCrudClient', () => {
    expect(usersOf('Shared/_Form.cshtml', 'Views/Shared/_Form.cshtml')).toHaveLength(87);
    expect(usersOf('Shared/_Index.cshtml', 'Views/Shared/_Index.cshtml')).toHaveLength(72);
    expect(usersOf('_LayoutIndex', 'Views/Shared/_LayoutIndex.cshtml')).toHaveLength(2);
    for (const rel of [
      'Views/Shared/_Form.cshtml',
      'Views/Shared/_Index.cshtml',
      'Views/Shared/_LayoutIndex.cshtml',
    ]) {
      expect(view(rel), rel).toContain('@RenderBody()');
      expect(view(rel), rel).toContain('@Html.AntiForgeryToken()');
      expect(view(rel), rel).toContain('lang="vi"');
      expect(view(rel), rel).not.toMatch(/placeholder=/);
    }
    expect(usersOf('_crossDomain', 'Views/Shared/_crossDomain.cshtml')).toEqual([
      'Views/Shared/_Form.cshtml',
      'Views/Shared/_Index.cshtml',
    ]);
    expect(view('Views/Shared/_crossDomain.cshtml')).toContain(
      'empty by design',
    );
    expect(src('src/components/BaseCrudClient.tsx')).toContain(
      'placeholder={f.placeholder ?? f.label}',
    );
  });

  it('SHARED nút/toolbar: _Bottom 1 nơi dùng F3/F4/F6, _Middle 0, _OrganizeIdDDL 30 view select không nhãn', () => {
    expect(
      usersOf('_BottomButtonsView', 'Views/Shared/_BottomButtonsView.cshtml'),
    ).toEqual(['Views/AntibioticType/AntibioticTypeQuerry.cshtml']);
    expect(
      usersOf('_MiddleButtonsView', 'Views/Shared/_MiddleButtonsView.cshtml'),
    ).toHaveLength(0);
    const querry = view('Views/AntibioticType/AntibioticTypeQuerry.cshtml');
    for (const needle of ['F3Text = "Thêm mới"', 'F4Text = "Sửa"', 'F6Text = "Xóa"']) {
      expect(querry).toContain(needle);
    }
    const client = src(
      'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
    );
    for (const label of ['Thêm mới', 'Sửa', 'Xóa']) {
      expect(client).toContain(label);
    }
    expect(
      usersOf(
        '_OrganizeIdDDLToolbarSearchView',
        'Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml',
      ),
    ).toHaveLength(30);
    const toolbar = view('Views/Shared/_OrganizeIdDDLToolbarSearchView.cshtml');
    expect(toolbar).toContain('<select id="OrganizeId" name="OrganizeId"');
    expect(toolbar).toContain('/Organize/GetChildTreeSelectJson');
    expect(placeholders(toolbar)).toEqual([]);
  });

  it('SHARED Error + BLOCKED Yibao: thông điệp gốc, Next error/404/403 không stack, ActiveX chỉ Gzyb include', () => {
    const error = view('Views/Shared/Error.cshtml');
    expect(error).toContain('Đã xảy ra sự cố, vui lòng liên hệ quản trị viên');
    expect(error).toContain('Chi tiết ngoại lệ');
    expect(src('src/app/error.tsx')).toContain('Đã xảy ra lỗi');
    expect(src('src/app/error.tsx')).toContain('Thử lại');
    expect(src('src/app/global-error.tsx')).toContain('Đã xảy ra lỗi');
    expect(src('src/app/not-found.tsx')).toContain('Không tìm thấy trang');
    expect(src('src/app/forbidden.tsx')).toContain('Không có quyền truy cập');

    expect(usersOf('_YibaoCommonView', 'Views/Shared/_YibaoCommonView.cshtml')).toEqual([
      'Areas/Settlement/Views/GzybBaseInfo/Index.cshtml',
    ]);
    const yibao = view('Views/Shared/_YibaoCommonView.cshtml');
    expect(yibao).toContain('GuianActiveX.cab');
    expect(yibao).toContain('GuianBaseActiveX.cab');
    expect(yibao).toContain('classid="clsid:');
  });

  it('DEAD ChargeCategoryBase/Form: bản sao mồ côi, field/placeholder đã phủ ở Next CommonLibrary/phan-loai-phi', () => {
    const form = view('Views/CommonLibrary/ChargeCategoryBase/Form.cshtml');
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      '',
      '',
      'Giữ tối đa 4 chữ số thập phân',
    ]);
    for (const label of ['Tổ chức', 'Tên', 'Mã', 'Mã đầu chữ', 'Loại nhóm lớn', 'Cờ ngoại trú/nội trú']) {
      expect(form).toContain(label);
    }
    // Khác bản sống SysCommonChargeCategoryForm: OrganizeId
    // đang bật ở bản chết, bị comment + org='*' ở bản sống.
    expect(form).toContain('<select id="OrganizeId" name="OrganizeId" class="form-control required">');
    const live = view('Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml');
    expect(live).toMatch(/@\*[\s\S]{0,40}<select id="OrganizeId"/);
    expect(live).toContain("orgId=*");
    const tabs = src('src/components/CommonLibraryTabs.tsx');
    expect(tabs).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(tabs).toContain("placeholder: 'Giữ tối đa 4 chữ số thập phân'");
    const page = src('src/app/thanh-toan/phan-loai-phi/page.tsx');
    expect(page).toContain("placeholder: 'Vui lòng nhập mã'");
  });

  it('DEAD DataMedicalInsurance/Demo/CloneButton: chết ở gốc, không endpoint/redirect/nút giả ở Next', () => {
    const dataMed = view('Views/DataMedicalInsurance/Index.cshtml');
    expect(dataMed).toContain('value="BHYT nông thôn mới"');
    expect(dataMed).not.toContain('onclick');

    const demoIndex = view('Views/Demo/Index.cshtml');
    expect(demoIndex).toContain('onclick="btn_edit()"');
    expect(demoIndex).not.toContain('function btn_edit');
    const demoForm = view('Views/Demo/Form.cshtml');
    expect(placeholders(demoForm)).toEqual(['Vui lòng nhập tên']);
    const demoController = readFileSync(
      join(hospWeb, 'Controllers/Sys/DemoController.cs'),
      'utf8',
    );
    expect(demoController).not.toContain('IActionResult');

    const clone = view('Views/ModuleButton/CloneButton.cshtml');
    expect(clone).toContain('/ModuleButton/GetCloneButtonTreeJson');
    expect(clone).toContain('/ModuleButton/SubmitCloneButton');
    const controllers = walk(join(hospWeb, 'Controllers'), /\.cs$/)
      .map((p) => readFileSync(p, 'utf8'))
      .join('\n');
    expect(controllers).not.toContain('GetCloneButtonTreeJson');
    expect(controllers).not.toContain('SubmitCloneButton');
    expect(controllers).not.toContain('CloneButton');

    const redirects = src('src/lib/legacy-route-redirects.ts');
    for (const dead of ['Demo', 'DataMedicalInsurance', 'CloneButton']) {
      expect(redirects).not.toContain(dead);
    }
  });
});
