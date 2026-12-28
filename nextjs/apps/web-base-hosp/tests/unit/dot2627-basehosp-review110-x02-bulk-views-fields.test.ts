import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2627 review110 slice1 (X-02): bulk cuối 24 view actionable
 * của mẫu số con dot-2626 (138/184 → 162/184; còn 22
 * SHARED/DEAD/BLOCKED chỉ phân loại chờ parent, không tự quyết).
 * Họ GzybBaseInfo 2 + CommonLibrary 6 + Consult 3 + Home/Login 6
 * + ModuleButton Details 1 + Rehab* 6, đối chiếu
 * field/label/placeholder/required/cột lưới với .cshtml gốc.
 *
 * Lệch thật sửa ở dot này:
 * - CommonLibrary: form gốc chỉ có placeholder ở dlmc/dlCode/sn,
 *   sfxmCode, yzpcmcsm và 6 ô đơn vị/hệ số; 70 field
 *   text/number/textarea còn lại thiếu placeholder nên
 *   BaseCrudClient mặc định trùng nhãn — thêm placeholder: ''.
 * - Consult: lưới phòng khám gốc có cột zsCode "Mã phòng khám",
 *   Next chỉ hiện tên (fallback mã) — thêm cột mã riêng.
 * - Login: placeholder gốc "Tài khoản đăng nhập"/"Mật khẩu đăng
 *   nhập" chưa có ở Next — thêm nguyên văn (mã xác minh tắt ở hệ
 *   thống, không dựng ô giả).
 * Nghiên cứu app tương tự: OpenMRS/Bahmni + OpenEMR/GNU Health
 * admin danh mục/hội chẩn/đăng nhập — nhãn rõ, placeholder gợi ý
 * phân biệt nhãn (không trùng nhãn), cột lưới đủ mã + tên.
 * Senior UI/UX tự approve: placeholder/keyword/cột nguyên văn
 * gốc; required fail-closed giữ nguyên; không flow ghi mới,
 * không sửa BaseCrudClient/base-bff/Shell dùng chung.
 * Residual: 22 SHARED/DEAD/BLOCKED chờ parent; BHYT ngoài
 * (Gzyb tab tra cứu), Notice MsgQueue khác phòng trò chuyện gốc,
 * captcha, SwithOrg, ủng hộ vendor, nhãn Tùy chọn/Sửa cuối.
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
  'Areas/Settlement/Views/GzybBaseInfo/Index.cshtml',
  'Areas/Settlement/Views/GzybBaseInfo/MedicalInsuranceCatalogue.cshtml',
  'Views/CommonLibrary/ChargeItemForm.cshtml',
  'Views/CommonLibrary/Index.cshtml',
  'Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml',
  'Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
  'Views/CommonLibrary/SysCommonStuffAdd.cshtml',
  'Views/CommonLibrary/SysMedicalOrderFrequencyForm.cshtml',
  'Views/Consult/ExpertForm.cshtml',
  'Views/Consult/Index.cshtml',
  'Views/Consult/NormalForm.cshtml',
  'Views/Home/About.cshtml',
  'Views/Home/Default.cshtml',
  'Views/Home/Index.cshtml',
  'Views/Home/Notice.cshtml',
  'Views/Home/UserOrgChoose.cshtml',
  'Views/Login/Index.cshtml',
  'Views/ModuleButton/Details.cshtml',
  'Views/RehabChargeClassification/Form.cshtml',
  'Views/RehabChargeClassification/Index.cshtml',
  'Views/RehabChargeItem/Form.cshtml',
  'Views/RehabChargeItem/Index.cshtml',
  'Views/RehabChargeItemComparison/Form.cshtml',
  'Views/RehabChargeItemComparison/Index.cshtml',
];

const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
const gridCols = (s: string) =>
  [...s.matchAll(/label:\s*['"]([^'"]+)['"],\s*name:\s*['"]([^'"]+)['"]/g)].map(
    (m) => `${m[2]}:${m[1]}`,
  );
/** Field form text/number/textarea thiếu placeholder (trùng nhãn). */
const missingPlaceholder = (s: string) =>
  [...s.matchAll(/\{ name: '[^']+', [^{}]*\}/g)]
    .map((m) => m[0])
    .filter(
      (f) =>
        !f.includes('placeholder') &&
        !f.includes('hideInForm') &&
        !f.includes("type: 'select'") &&
        !f.includes("type: 'checkbox'") &&
        !f.includes("name: 'zt'"),
    );

const tabs = src('src/components/CommonLibraryTabs.tsx');
const commonPage = src('src/app/he-thong/thu-vien-chung/page.tsx');
const consult = src('src/app/he-thong/tu-van/ConsultClient.tsx');
const login = src('src/components/LoginForm.tsx');
const crud = src('src/components/BaseCrudClient.tsx');

describe('dot-2627 review110 X-02 bulk 24 view actionable', () => {
  it('24 view gốc tồn tại và đều nêu đích danh trong views-matrix', () => {
    const matrix = src('docs/views-matrix.md');
    const section = matrix.slice(matrix.indexOf('## X-02 họ GzybBaseInfo'));
    for (const v of VIEWS) {
      expect(existsSync(join(hospWeb, v)), v).toBe(true);
      expect(section, v).toContain(v);
    }
  });

  it('BaseCrudClient mặc định placeholder trùng nhãn nên placeholder rỗng phải khai rõ', () => {
    expect(crud).toContain('placeholder={f.placeholder ?? f.label}');
  });

  it('CommonLibrary: keyword/placeholder gốc nguyên văn, 70 field còn lại placeholder rỗng dot-2627', () => {
    expect(placeholders(view(VIEWS[3]))).toEqual([
      'Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia',
      'Quy cách',
      'Tên nhà sản xuất',
      'Tên',
      'Tên/Mã/Mã đầu chữ',
      'Tên nhà sản xuất',
      'Tên/Mã/Mã đầu chữ',
      'Mã/Tên',
    ]);
    // Placeholder form gốc: chỉ các ô dưới đây có chữ, còn lại rỗng.
    expect(placeholders(view(VIEWS[2])).filter(Boolean)).toEqual([
      'Vui lòng nhập mã',
    ]);
    expect(placeholders(view(VIEWS[4]))).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      '',
      '',
      'Giữ tối đa 4 chữ số thập phân',
    ]);
    const unitPh = [
      'Đơn vị nội trú',
      'Hệ số chuyển đổi nội trú',
      'Đơn vị ngoại trú',
      'Hệ số chuyển đổi ngoại trú',
      'Đơn vị kho thuốc',
      'Hệ số chuyển đổi kho thuốc',
    ];
    expect(placeholders(view(VIEWS[5]))).toEqual(unitPh);
    expect(placeholders(view(VIEWS[6]))).toEqual(unitPh);
    expect(placeholders(view(VIEWS[7]))).toEqual(['VD:mỗi ngày 3 lần']);
    for (const ph of [
      "keywordPlaceholder: 'Tên'",
      "keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'",
      "keywordPlaceholder: 'Mã/Tên'",
      "placeholder: 'Vui lòng nhập tên'",
      "placeholder: 'Vui lòng nhập mã'",
      "placeholder: 'Giữ tối đa 4 chữ số thập phân'",
      "placeholder: 'VD:mỗi ngày 3 lần'",
      "placeholder: 'Đơn vị kho thuốc'",
      "placeholder: 'Hệ số chuyển đổi nội trú'",
    ]) {
      expect(tabs + commonPage, ph).toContain(ph);
    }
    expect(tabs).toContain(
      "commonLibraryYpKeywordPlaceholder = 'Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia'",
    );
    // Không field form text/number/textarea nào còn trùng nhãn.
    expect(missingPlaceholder(tabs)).toEqual([]);
    expect(missingPlaceholder(commonPage)).toEqual([]);
    expect((tabs.match(/placeholder: ''/g) ?? []).length).toBe(47);
    expect((commonPage.match(/placeholder: ''/g) ?? []).length).toBe(23);
  });

  it('Consult: keyword/cột khoa + phòng (thêm Mã phòng khám dot-2627)/form thường nguyên văn', () => {
    expect(placeholders(view(VIEWS[9]))).toEqual(['Tên khoa/Mã khoa']);
    expect(gridCols(view(VIEWS[9]))).toEqual([
      'Code:Mã khoa',
      'Name:Tên khoa',
      'operate:Thao tác',
      'zsId:Khóa chính',
      'zsCode:Mã phòng khám',
      'zsmc:Tên phòng khám',
      'CreateTime:Thời gian tạo',
      'CreatorCode:Người tạo',
      'zt:Hiệu lực',
    ]);
    for (const label of [
      'placeholder="Tên khoa/Mã khoa"',
      '>Mã khoa</th>',
      '>Tên khoa</th>',
      '>Thao tác</th>',
      '>Mã phòng khám</th>',
      '>Tên phòng khám</th>',
      '>Thời gian tạo</th>',
      '>Người tạo</th>',
      '>Hiệu lực</th>',
      'room.zsCode',
      'Tổ chức *',
      'Khoa *',
      'Số phòng khám *',
    ]) {
      expect(consult, label).toContain(label);
    }
    const normal = view(VIEWS[10]);
    for (const label of ['Mã cơ sở:', 'Tổ chức:', 'Mã khoa:', 'Khoa:', 'Số phòng khám:']) {
      expect(normal, label).toContain(label);
    }
  });

  it('Login: placeholder gốc nguyên văn dot-2627, không ô mã xác minh giả', () => {
    expect(placeholders(view(VIEWS[16]))).toEqual([
      'Tài khoản đăng nhập',
      'Mật khẩu đăng nhập',
      'Mã xác minh',
    ]);
    expect(login).toContain('placeholder="Tài khoản đăng nhập"');
    expect(login).toContain('placeholder="Mật khẩu đăng nhập"');
    expect(login).not.toContain('placeholder="Mã xác minh"');
    expect(login).toContain('Không dùng mã xác minh');
  });

  it('Gzyb/Home/ModuleButton Details: nhãn gốc = đích Next, residual ghi rõ', () => {
    const catalogue = view(VIEWS[1]);
    for (const label of ['Danh mục:', 'Số phiên bản:', 'Thuốc/Tên hạng mục:']) {
      expect(catalogue, label).toContain(label);
    }
    const gzyb = src(
      'src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx',
    );
    for (const label of ['Danh mục:', 'Số phiên bản:', 'Thuốc/Tên hạng mục:']) {
      expect(gzyb, label).toContain(label);
    }
    expect(src('src/app/gioi-thieu/page.tsx')).toContain('Giới thiệu nền tảng');
    expect(src('src/app/page.tsx')).toContain('Trang chủ — Quản trị bệnh viện');
    expect(src('src/app/thong-bao/page.tsx')).toContain('Thông báo hệ thống');
    expect(src('src/app/chon-co-so/page.tsx')).toContain('Chọn cơ sở y tế');
    const details = view(VIEWS[17]);
    for (const label of [
      'Tên:',
      'Mã:',
      'Kết nối:',
      'Thứ tự:',
      'Tùy chọn:',
      'Mô tả:',
      'Người tạo:',
      'Thời gian tạo:',
      'Người sửa:',
      'Thời gian sửa:',
    ]) {
      expect(details, label).toContain(label);
    }
    const mb = src('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    for (const label of [
      'placeholder="Vui lòng nhập tên"',
      'placeholder="Vui lòng nhập mã"',
      'Kết nối',
      'Thứ tự',
      'Hiệu lực',
      'Mô tả',
      "'Người tạo'",
      "'Thời gian tạo'",
      "'Thời gian sửa cuối'",
    ]) {
      expect(mb, label).toContain(label);
    }
  });

  it('Rehab*: keyword/cột/required gốc = Next, placeholder rỗng nguyên văn', () => {
    for (const idx of [19, 21, 23]) {
      expect(placeholders(view(VIEWS[idx]))).toEqual(['Tên/Mã/Mã đầu chữ']);
    }
    expect(gridCols(view(VIEWS[19]))).toContain('py:Mã đầu chữ');
    expect(gridCols(view(VIEWS[21]))).toContain(
      'CollectionMethod:Phương thức tính phí',
    );
    expect(gridCols(view(VIEWS[23]))).toContain(
      'kfsfxmCode:Mã hạng mục phục hồi chức năng',
    );
    const pages = [
      'src/app/phuc-hoi/phan-loai-phi/page.tsx',
      'src/app/phuc-hoi/hang-muc-phi/page.tsx',
      'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx',
    ].map(src);
    for (const page of pages) {
      expect(page).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
      expect(page).toContain("placeholder: ''");
      expect(missingPlaceholder(page)).toEqual([]);
    }
    expect(pages[1]).toContain("label: 'Phương thức tính phí'");
    expect(pages[2]).toContain(
      "label: 'Tên hạng mục phục hồi chức năng', required: true",
    );
  });

  it('mẫu số con X-02: bulk này 162/184, dot-2631 đóng 22 còn lại thành 184/184', () => {
    const doc = src('docs/x-coverage-denominators.md');
    expect(doc).toContain('184/184');
    expect(doc).toContain('22/22');
    expect(doc).toContain('0 view chưa nêu');
  });
});
