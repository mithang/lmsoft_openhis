import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2615 review106 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required/cột lưới họ PharmacyWindow /
 * PharmacyDepartment (+OpenMedicine) / SysMedicineAuthorityRelation
 * (tiếp Staff dot-2560, Department/Organize dot-2563, Role/User
 * dot-2565, Duty/Module dot-2567, PharmacyDrugStorage dot-2570,
 * Charge dot-2573, Medicine dot-2576, ProductManage dot-2600,
 * Ward dot-2606, Items/Product dot-2609, clinical dict dot-2612).
 * 8 view Views gốc. Đích Next /du-lieu-co-ban/cua-so-phat-thuoc,
 * /du-lieu-co-ban/khoa-duoc (+/danh-sach-mo),
 * /thanh-toan/quan-he-uy-quyen-thuoc. Quét .cshtml thật + Next.
 *
 * Lệch thật sửa ở dot này: PharmacyWindow Form gốc yfckmc/yfckCode
 * placeholder "Vui lòng nhập tên" (mã cũng nguyên văn "tên" — bug
 * chữ gốc, giữ nguyên văn như các họ trước, ghi residual), px
 * placeholder=""; OpenMadicineForm px placeholder="". Next thiếu
 * cả hai nên BaseCrudClient mặc định trùng nhãn
 * (placeholder ?? label). PharmacyDepartment Form đã nguyên văn
 * dot-2579, AuthorityRelation keyword/cột đã đúng dot-2493/1501,
 * khóa lại. Nghiên cứu app tương tự: OpenMRS/Bahmni pharmacy
 * dispensing point + Bahmni/OpenEMR pharmacy department/stock
 * location, GNU Health pharmacy (nhãn rõ, placeholder gợi ý phân
 * biệt nhãn, cột lưới chỉ field lưới hiện gốc, gán quyền theo cây)
 * — senior tự approve: placeholder/keyword nguyên văn gốc, không
 * trùng nhãn; nhãn rõ nghĩa đã khóa cũ giữ nguyên; required
 * fail-closed giữ nguyên; không flow ghi mới, không sửa
 * BaseCrudClient/base-bff dùng chung (placeholder lọc cây quyền
 * "Lọc theo tên / mã quyền" lệch gốc "Tên quyền" ghi residual).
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
  'Views/PharmacyWindow/Index.cshtml',
  'Views/PharmacyWindow/Form.cshtml',
  'Views/PharmacyDepartment/Index.cshtml',
  'Views/PharmacyDepartment/Form.cshtml',
  'Views/PharmacyDepartment/OpenMedicineIndex.cshtml',
  'Views/PharmacyDepartment/OpenMadicineForm.cshtml',
  'Views/SysMedicineAuthorityRelation/Index.cshtml',
  'Views/SysMedicineAuthorityRelation/Form.cshtml',
];

const placeholders = (s: string) =>
  [...s.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1]);
const gridCols = (s: string) =>
  [...s.matchAll(/label:\s*['"]([^'"]+)['"],\s*name:\s*['"]([^'"]+)['"]/g)].map(
    (m) => `${m[2]}:${m[1]}`,
  );

const windowPage = src('src/app/du-lieu-co-ban/cua-so-phat-thuoc/page.tsx');
const deptPage = src('src/app/du-lieu-co-ban/khoa-duoc/page.tsx');
const openPage = src('src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx');
const relPage = src('src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx');
const crud = src('src/components/BaseCrudClient.tsx');

describe('dot-2615 review106 X-02 PharmacyWindow/Department/AuthorityRelation views-fields', () => {
  it('8 view gốc tồn tại + matrix ghi họ review106', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ PharmacyWindow/PharmacyDepartment/SysMedicineAuthorityRelation (review106, dot-2615)',
    );
  });

  it('PharmacyWindow Index: keyword + cột gốc = Next keyword/cột', () => {
    const idx = view('Views/PharmacyWindow/Index.cshtml');
    expect(placeholders(idx)).toEqual(['Tên/Mã']);
    expect(gridCols(idx)).toEqual([
      'yfckId:Khóa chính',
      'yfckmc:Tên',
      'yfckCode:Mã',
      'px:Thứ tự',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
    ]);
    expect(windowPage).toContain("keywordPlaceholder: 'Tên/Mã'");
    for (const f of ['yfckmc', 'yfckCode', 'px', 'zt']) {
      expect(windowPage, f).toContain(`name: '${f}'`);
    }
  });

  it('PharmacyWindow Form: placeholder nguyên văn gốc (kể cả mã="tên")', () => {
    const form = view('Views/PharmacyWindow/Form.cshtml');
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập tên',
      '',
    ]);
    expect(form).toContain('id="yfckmc" name="yfckmc" type="text" class="form-control required" placeholder="Vui lòng nhập tên"');
    expect(form).toContain('id="yfckCode" name="yfckCode" type="text" class="form-control required" placeholder="Vui lòng nhập tên"');
    expect(form).toContain('id="px" name="px" type="text" class="form-control" placeholder=""');
    expect(form).toContain('<label for="zt">Hiệu lực</label>');
    expect(windowPage).toContain(
      "{ name: 'yfckmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(windowPage).toContain(
      "{ name: 'yfckCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(windowPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: '' }",
    );
  });

  it('PharmacyDepartment Index/Form: keyword/cột/placeholder đã nguyên văn, khóa lại', () => {
    const idx = view('Views/PharmacyDepartment/Index.cshtml');
    expect(placeholders(idx)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(gridCols(idx)).toEqual([
      'yfbmId:Khóa chính',
      'yfbmmc:Tên',
      'yfbmCode:Mã',
      'py:Mã đầu chữ',
      'ksCode:Mã khoa',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);
    const form = view('Views/PharmacyDepartment/Form.cshtml');
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên',
      'Vui lòng nhập mã',
      'Vui lòng nhập mã khoa',
      '',
      '',
    ]);
    expect(deptPage).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(deptPage).toContain("placeholder: 'Vui lòng nhập tên'");
    expect(deptPage).toContain("placeholder: 'Vui lòng nhập mã'");
    expect(deptPage).toContain("placeholder: 'Vui lòng nhập mã khoa'");
  });

  it('OpenMedicine Index/Form: keyword/cột gốc, px placeholder rỗng nguyên văn', () => {
    const idx = view('Views/PharmacyDepartment/OpenMedicineIndex.cshtml');
    expect(placeholders(idx)).toEqual(['Tên/Mã/Mã đầu chữ']);
    expect(gridCols(idx)).toEqual([
      'Id:Khóa chính',
      'yfbmmc:Tên khoa dược',
      'dlmc:Tên nhóm lớn',
      'zt:Hiệu lực',
      'CreatorCode:Người tạo',
      'CreateTime:Thời gian tạo',
      'LastModifierCode:Sửa cuối',
      'LastModifyTime:Thời gian sửa cuối',
      'px:Thứ tự',
    ]);
    const form = view('Views/PharmacyDepartment/OpenMadicineForm.cshtml');
    expect(placeholders(form)).toEqual(['']);
    expect(form).toContain('id="px" name="px" type="text" class="form-control" placeholder=""');
    expect(openPage).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(openPage).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }",
    );
  });

  it('AuthorityRelation Index/Form: keyword nhân viên/quyền/cây + cột gốc', () => {
    const idx = view('Views/SysMedicineAuthorityRelation/Index.cshtml');
    expect(placeholders(idx)).toEqual([
      'Mã nhân viên/Họ tên/Khoa phòng',
      'Mã quyền/Tên quyền',
    ]);
    // zt 2 lưới bị comment // ở gốc nên gridCols vẫn quét thấy;
    // Next giữ zt cột phụ đã ghi residual dot-2493.
    expect(gridCols(idx)).toContain('gh:Mã nhân viên');
    expect(gridCols(idx)).toContain('Name:Họ tên');
    expect(gridCols(idx)).toContain('DepartmentName:Khoa');
    expect(gridCols(idx)).toContain('qxCode:Mã quyền');
    expect(gridCols(idx)).toContain('qxmc:Quyền');
    const form = view('Views/SysMedicineAuthorityRelation/Form.cshtml');
    expect(placeholders(form)).toEqual(['Tên quyền']);
    expect(relPage).toContain(
      "keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng'",
    );
    expect(crud).toContain('placeholder="Mã quyền/Tên quyền"');
  });
});
