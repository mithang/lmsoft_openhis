import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2576 review93 slice1 (X-02): đối chiếu field/label/placeholder/
 * keyword/required từng view họ Medicine chưa phủ (tiếp Staff
 * dot-2560, Department/Organize dot-2563, Role/User dot-2565,
 * Duty/Module dot-2567, PharmacyDrugStorage dot-2570, Charge
 * dot-2573). 9 view gốc Views/: SysMedicine Index/SysMedicineAdd,
 * MedicineSupplier Index/Form, SysMedicineAuthority Index/Form,
 * SysMedicineAuthorityRelation Index/Form,
 * SysMedicineElectronicPrescription Index. Đích Next:
 * /du-lieu-co-ban/thuoc, nha-cung-cap-thuoc, don-thuoc-dien-tu,
 * /thanh-toan/uy-quyen-thuoc, quan-he-uy-quyen-thuoc. Quét .cshtml
 * thật + source Next.
 *
 * Lệch thật sửa ở dot này: các trang thiếu placeholder form/tìm kiếm
 * nên BaseCrudClient mặc định trùng nhãn, trong khi gốc:
 * SysMedicineAdd chỉ 7 ô có placeholder nguyên văn (kcyjz "Đặt giá
 * trị theo đơn vị nhỏ nhất", zycldw/zycls/mzcldw/mzcls/bzdw/bzs
 * "Đơn vị/Hệ số chuyển đổi nội trú/ngoại trú/kho thuốc"), còn lại
 * không thuộc tính placeholder; MedicineSupplier/Form "Vui lòng
 * nhập tên/mã/địa chỉ/số điện thoại liên hệ", py/px placeholder
 * rỗng, Bz textarea không placeholder; SysMedicineAuthority/Form
 * qxCode "Vui lòng nhập mã", qxmc placeholder rỗng;
 * SysMedicineElectronicPrescription/Index ô tìm genname/medListCodg
 * không thuộc tính placeholder.
 * Nghiên cứu app tương tự: Bahmni/OpenMRS drug formulary admin
 * (thuốc = concept + dosage form/strength/dose riêng, nhãn rõ, gợi
 * ý nhập phân biệt nhãn, required nhất quán) — senior tự approve:
 * placeholder/keyword là gợi ý nguyên văn gốc, không trùng nhãn
 * (tiền lệ dot-2560/2563/2565/2567/2570/2573); nhãn rõ nghĩa đã
 * khóa cũ giữ nguyên; required fail-closed giữ nguyên; không thêm
 * flow ghi mới, không sửa BaseCrudClient dùng chung.
 * Residual ghi docs/views-matrix.md mục Medicine: nhãn lưới lệch
 * nhãn Form (Đơn vị lẻ/Đơn vị đóng gói, Mã/Tên quyền), px chỉ cột
 * gốc nhưng Next có ô form, required dấu * lệch class required ở
 * gốc (ycmc/zxdw/qxmc), placeholder lọc cây gán quyền trong
 * BaseCrudClient dùng chung.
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
  'Views/SysMedicine/Index.cshtml',
  'Views/SysMedicine/SysMedicineAdd.cshtml',
  'Views/MedicineSupplier/Index.cshtml',
  'Views/MedicineSupplier/Form.cshtml',
  'Views/SysMedicineAuthority/Index.cshtml',
  'Views/SysMedicineAuthority/Form.cshtml',
  'Views/SysMedicineAuthorityRelation/Index.cshtml',
  'Views/SysMedicineAuthorityRelation/Form.cshtml',
  'Views/SysMedicineElectronicPrescription/Index.cshtml',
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

describe('dot2576 X-02 họ Medicine views fields', () => {
  it('9 view gốc tồn tại và matrix có mục X-02 họ Medicine', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain('## X-02 họ Medicine (review93, dot-2576)');
    for (const v of VIEWS) {
      expect(matrix, v).toContain(v.replace('Views/', ''));
    }
  });

  it('SysMedicine: Index keyword/cột + Add placeholder nguyên văn khớp thuoc', () => {
    const index = view('Views/SysMedicine/Index.cshtml');
    expect(index).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Tên/Mã/Mã đầu chữ"',
    );
    expect(gridCols(index).slice(0, 30)).toEqual([
      'Khóa chính', 'Đồng bộ', 'Mã thuốc', 'Tên thuốc', 'Mã BHYT',
      'Tên BHYT quốc gia', 'Mã BHYT quốc gia', 'Mã BHYT nông thôn mới',
      'Quy cách thuốc', 'Tên thương mại', 'Mã đầu chữ',
      'Tính chất tự trả', 'Giá bán lẻ', 'Đơn vị đóng gói',
      'Số lượng lẻ ngoại trú', 'Đơn vị lẻ ngoại trú',
      'Số lượng lẻ nội trú', 'Đơn vị lẻ nội trú', 'Đơn vị định giá',
      'Tỷ lệ tự trả', 'Nhóm lớn', 'Tên nhà sản xuất',
      'Mã đóng gói thuốc', 'Cờ ngoại trú/nội trú', 'Giá trần BHYT',
      'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối',
    ]);
    const add = view('Views/SysMedicine/SysMedicineAdd.cshtml');
    // Chỉ 7 placeholder trong toàn form gốc, đúng field này.
    expect([...add.matchAll(/placeholder="([^"]*)"/g)].map((m) => m[1])).toEqual([
      'Đặt giá trị theo đơn vị nhỏ nhất',
      'Đơn vị nội trú',
      'Hệ số chuyển đổi nội trú',
      'Đơn vị ngoại trú',
      'Hệ số chuyển đổi ngoại trú',
      'Đơn vị kho thuốc',
      'Hệ số chuyển đổi kho thuốc',
    ]);
    for (const [id, ph] of [
      ['kcyjz', 'Đặt giá trị theo đơn vị nhỏ nhất'],
      ['zycldw', 'Đơn vị nội trú'],
      ['zycls', 'Hệ số chuyển đổi nội trú'],
      ['mzcldw', 'Đơn vị ngoại trú'],
      ['mzcls', 'Hệ số chuyển đổi ngoại trú'],
      ['bzdw', 'Đơn vị kho thuốc'],
      ['bzs', 'Hệ số chuyển đổi kho thuốc'],
    ]) {
      expect(add, id).toMatch(
        new RegExp(`id="${id}"[^>]*placeholder="${ph}"`),
      );
    }
    // Required class gốc (fail-closed Next giữ, không nới).
    for (const id of ['ypmc', 'py', 'ypCode', 'ypgg', 'jldw', 'jl', 'lsj', 'zycldw', 'mzcldw', 'bzdw']) {
      expect(add, id).toMatch(
        new RegExp(`id="${id}"[^>]*class="form-control required`),
      );
    }
    expect(formLabels(add)).toContain('Tên thuốc');
    expect(formLabels(add)).toContain('Giá trị cảnh báo tồn kho');

    const p = src('src/app/du-lieu-co-ban/thuoc/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    // 7 placeholder nguyên văn gốc.
    for (const [name, label, ph] of [
      ['bzdw', 'Đơn vị đóng gói', 'Đơn vị kho thuốc'],
      ['zycldw', 'Đơn vị nội trú', 'Đơn vị nội trú'],
      ['zycls', 'Số lượng lẻ nội trú', 'Hệ số chuyển đổi nội trú'],
      ['mzcldw', 'Đơn vị ngoại trú', 'Đơn vị ngoại trú'],
      ['mzcls', 'Số lượng lẻ ngoại trú', 'Hệ số chuyển đổi ngoại trú'],
      ['bzs', 'Hệ số chuyển đổi kho thuốc', 'Hệ số chuyển đổi kho thuốc'],
      ['kcyjz', 'Giá trị cảnh báo tồn kho', 'Đặt giá trị theo đơn vị nhỏ nhất'],
    ]) {
      expect(p, name).toContain(
        `name: '${name}', label: '${label}', placeholder: '${ph}'`,
      );
    }
    // Ô chữ/số/textarea còn lại: gốc không thuộc tính placeholder.
    for (const [name, label] of [
      ['ypCode', 'Mã thuốc'], ['ypmc', 'Tên thuốc'], ['py', 'Mã đầu chữ'],
      ['lsj', 'Giá bán lẻ'], ['px', 'Thứ tự'], ['ypgg', 'Quy cách thuốc'],
      ['jldw', 'Đơn vị liều'], ['jl', 'Hệ số chuyển đổi liều'],
      ['spm', 'Tên thương mại'], ['pzwh', 'Số đăng ký'],
      ['mrjl', 'Liều dùng mặc định'], ['gjybdm', 'Mã BHYT quốc gia'],
      ['gjybmc', 'Tên BHYT quốc gia'], ['ybdm', 'Mã BHYT'],
      ['ybgg', 'Quy cách BHYT'], ['zfbl', 'Tỷ lệ tự trả'],
      ['bz', 'Ghi chú'], ['pfj', 'Giá bán buôn'],
      ['zxdw', 'Đơn vị nhỏ nhất'], ['dcxl', 'Giới hạn một lần'],
      ['mbxl', 'Giới hạn bệnh mạn tính'], ['ycmc', 'Tên nhà sản xuất'],
      ['jlfwks', 'Liều một lần từ'], ['jlfwjs', 'Liều một lần đến'],
      ['pcfwks', 'Phạm vi tần suất từ (lần/giờ)'],
      ['pcfwjs', 'Phạm vi tần suất đến (lần/giờ)'],
      ['DDDnum', 'Giá trị DDD'], ['DDDdw', 'Đơn vị DDD'],
      ['kssjldw', 'Đơn vị liều kháng sinh (g)'], ['xj', 'Hiệu giá (mg)'],
    ]) {
      expect(p, name).toContain(
        `name: '${name}', label: '${label}', placeholder: ''`,
      );
    }
    // danh-muc-thuoc là trang quản trị SysMedicine trùng lặp cùng
    // list/form/submit gốc: cùng 37 placeholder, không lệch hai trang.
    const p2 = src('src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx');
    expect(p2).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(p2.split(', placeholder:').length - 1).toBe(37);
    for (const snippet of [
      "name: 'bzdw', label: 'Đơn vị đóng gói', placeholder: 'Đơn vị kho thuốc'",
      "name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', placeholder: 'Đặt giá trị theo đơn vị nhỏ nhất'",
      "name: 'ypmc', label: 'Tên thuốc', placeholder: ''",
      "name: 'bz', label: 'Ghi chú', placeholder: ''",
    ]) {
      expect(p2).toContain(snippet);
    }
  });

  it('MedicineSupplier: Index keyword/cột + Form nhãn/placeholder khớp nha-cung-cap-thuoc', () => {
    const index = view('Views/MedicineSupplier/Index.cshtml');
    expect(index).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Mã đầu chữ', 'Địa chỉ liên hệ',
      'Số điện thoại liên hệ', 'Hiệu lực', 'Người tạo', 'Thời gian tạo',
      'Sửa cuối', 'Thời gian sửa cuối', 'Thứ tự',
    ]);
    const form = view('Views/MedicineSupplier/Form.cshtml');
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Tên', 'Mã', 'Địa chỉ', 'Số điện thoại liên hệ',
      'Mã đầu chữ', 'Thứ tự', 'Tùy chọn', 'Ghi chú',
    ]);
    for (const [id, ph] of [
      ['gysmc', 'Vui lòng nhập tên'],
      ['gysCode', 'Vui lòng nhập mã'],
      ['Dz', 'Vui lòng nhập địa chỉ'],
      ['Lxdh', 'Vui lòng nhập số điện thoại liên hệ'],
      ['py', ''],
      ['px', ''],
    ]) {
      expect(form, id).toMatch(
        new RegExp(`id="${id}"[^>]*placeholder="${ph}"`),
      );
    }
    expect(form).toMatch(
      /<textarea id="Bz" name="Bz" class="form-control" style="height: 60px;"><\/textarea>/,
    );
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/du-lieu-co-ban/nha-cung-cap-thuoc/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    for (const [name, label, ph] of [
      ['gysmc', 'Tên', 'Vui lòng nhập tên'],
      ['gysCode', 'Mã', 'Vui lòng nhập mã'],
      ['Dz', 'Địa chỉ', 'Vui lòng nhập địa chỉ'],
      ['Lxdh', 'Số điện thoại liên hệ', 'Vui lòng nhập số điện thoại liên hệ'],
      ['py', 'Mã đầu chữ', ''],
      ['px', 'Thứ tự', ''],
      ['Bz', 'Ghi chú', ''],
    ]) {
      expect(p, name).toContain(
        `name: '${name}', label: '${label}', placeholder: '${ph}'`,
      );
    }
  });

  it('SysMedicineAuthority: Index keyword/cột + Form placeholder khớp uy-quyen-thuoc', () => {
    const index = view('Views/SysMedicineAuthority/Index.cshtml');
    expect(index).toContain('placeholder="Mã quyền/Tên quyền"');
    expect(gridCols(index)).toEqual([
      'qxId', 'Mã', 'Tên', 'Loại', 'Nội dung quyền', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
    ]);
    const form = view('Views/SysMedicineAuthority/Form.cshtml');
    expect(form).toMatch(
      /id="qxCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    // qxmc dấu * ở nhãn nhưng class không required, placeholder rỗng.
    expect(form).toMatch(/id="qxmc"[^>]*class="form-control" placeholder=""/);
    expect(form).toContain('<option value="1">Thuốc đặc biệt</option>');
    expect(form).toContain('<option value="2">Nhóm thu phí lớn</option>');
    expect(form).toContain('<option value="3">Kháng sinh</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/thanh-toan/uy-quyen-thuoc/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Mã quyền/Tên quyền'");
    expect(p).toContain(
      "name: 'qxCode', label: 'Mã quyền', placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'qxmc', label: 'Tên quyền', placeholder: ''",
    );
    // Required fail-closed giữ nguyên dù class gốc qxmc thiếu.
    expect(p).toMatch(/name: 'qxmc'[^}]*required: true/);
  });

  it('SysMedicineAuthorityRelation: keyword hai lưới + cây gán quyền khớp quan-he-uy-quyen-thuoc', () => {
    const index = view('Views/SysMedicineAuthorityRelation/Index.cshtml');
    expect(index).toContain(
      'id="txt_keyword_User" type="text" class="form-control" placeholder="Mã nhân viên/Họ tên/Khoa phòng"',
    );
    expect(index).toContain(
      'id="txt_keyword_Qx" type="text" class="form-control" placeholder="Mã quyền/Tên quyền"',
    );
    expect(gridCols(index)).toEqual([
      'id', 'Mã nhân viên', 'Họ tên', 'Khoa', 'Hiệu lực',
      'id', 'Họ tên', 'Mã quyền', 'Quyền', 'Hiệu lực',
    ]);
    const form = view('Views/SysMedicineAuthorityRelation/Form.cshtml');
    expect(form).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Tên quyền"',
    );

    const p = src('src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx');
    expect(p).toContain(
      "keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng'",
    );
    expect(p).toContain('medicineAuthorityAssignment: true');
    // Lưới quyền đã gán trong BaseCrudClient dùng chung đúng gốc;
    // placeholder lọc cây gán quyền lệch gốc ghi residual matrix.
    const crud = src('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('placeholder="Mã quyền/Tên quyền"');
    expect(matrix).toContain('Lọc theo tên / mã quyền');
  });

  it('SysMedicineElectronicPrescription: ô tìm không placeholder + cột/option khớp don-thuoc-dien-tu', () => {
    const index = view('Views/SysMedicineElectronicPrescription/Index.cshtml');
    expect(formLabels(index)).toEqual([
      'Tên thuốc', 'Mã BHYT quốc gia', 'Loại thuốc', 'Cờ hiệu lực',
    ]);
    expect(index).toMatch(/<input id="genname" type="text" class="form-control" \/>/);
    expect(index).toMatch(/<input id="medListCodg" type="text" class="form-control" \/>/);
    expect(index).not.toContain('placeholder=');
    expect(gridCols(index)).toEqual([
      'Mã danh mục y tế', 'Số hiệu thuốc quốc gia', 'Tên chung',
      'Tên thương mại', 'Tên đăng ký', 'Loại danh mục',
      'Tên loại danh mục', 'Tên quy cách', 'Nhà sản xuất',
      'Số đăng ký', 'Tên dạng bào chế', 'Đơn vị đóng gói nhỏ nhất',
      'Số lượng đóng gói nhỏ nhất', 'Đơn vị bào chế nhỏ nhất',
      'Mã vùng quỹ chung', 'Tên vùng quỹ chung', 'Cờ hai kênh',
      'Cờ quỹ chung ngoại trú', 'Thời gian bắt đầu', 'Thời gian kết thúc',
    ]);
    expect(index).toContain(
      '<option value="101">Thuốc Tây y và thuốc thành phẩm Đông y</option>',
    );
    expect(index).toContain(
      '<option value="102">Thuốc thang Đông y</option>',
    );

    const p = src('src/app/du-lieu-co-ban/don-thuoc-dien-tu/page.tsx');
    expect(p).toContain('hideKeyword: true');
    expect(p).toContain(
      "name: 'genname', label: 'Tên thuốc', placeholder: ''",
    );
    expect(p).toContain(
      "name: 'medListCodg', label: 'Mã BHYT quốc gia', placeholder: ''",
    );
    expect(p).toContain("label: 'Thuốc Tây y và thuốc thành phẩm Đông y'");
    expect(p).toContain("label: 'Thuốc thang Đông y'");
  });
});
