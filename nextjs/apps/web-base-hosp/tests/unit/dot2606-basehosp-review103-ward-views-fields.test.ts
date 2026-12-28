import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2606 review103 slice1 (X-02): đối chiếu field/label/
 * placeholder/keyword/required họ Ward/SysWardRoom/SysWardBed
 * chưa audit placeholder/field (tiếp Staff dot-2560, Department/
 * Organize dot-2563, Role/User dot-2565, Duty/Module dot-2567,
 * PharmacyDrugStorage dot-2570, Charge dot-2573, Medicine
 * dot-2576, ProductManage dot-2600). 6 view gốc thật Views/Ward,
 * Views/SysWardRoom, Views/SysWardBed Index+Form (A328/A332,
 * A494/A495, A500/A501). Đích Next /thanh-toan/khu-phong,
 * phong-benh, giuong-benh. Quét .cshtml thật + source Next.
 *
 * Lệch thật sửa ở dot này: 3 trang thiếu placeholder form nên
 * BaseCrudClient mặc định trùng nhãn (placeholder ?? label), trong
 * khi gốc Ward bqmc/bqCode "Vui lòng nhập tên/mã" + py/px/kzr_gh/
 * hsz_gh/kfzlsz_gh rỗng; SysWardRoom bfNo/bfCode "Vui lòng nhập
 * số phòng/mã" + bz (textarea không thuộc tính)/px rỗng;
 * SysWardBed cwCode/cwmc không thuộc tính placeholder. Keyword
 * Index cả 3 đã đúng từ trước. Thêm: 4 phí cwf/djyyjsf/bszlf/
 * yymjkqjhf là cột lưới SysWardBed/Index gốc (API grid trả, typed
 * schema đã có) nhưng Next thiếu cột — hiện hideInForm chỉ đọc
 * (form gốc khối phí nằm comment Razor, không vào form/payload).
 * Nghiên cứu app tương tự: OpenMRS/Bahmni bed management + Odoo/
 * HIS admin catalog (khu/phòng/giường là cây vị trí, nhãn rõ,
 * placeholder là gợi ý hành động phân biệt nhãn, required nhất
 * quán) — senior tự approve: placeholder/keyword nguyên văn gốc,
 * không trùng nhãn; nhãn rõ nghĩa đã khóa cũ giữ nguyên; required
 * fail-closed giữ nguyên; không thêm flow ghi mới, không sửa
 * BaseCrudClient/base-bff dùng chung.
 * Residual ghi docs/views-matrix.md mục Ward: OrganizeId form gốc
 * do org phiên ép; thứ tự một fields[] lệch lưới/form gốc; nhãn
 * kfzlsz_gh lưới "Kỹ thuật viên…" vs Form/Next "Trưởng kỹ thuật
 * viên…", zt Form "Trạng thái/Hiệu lực" vs Next "Hiệu lực";
 * mã tự sinh GetNewFieldUniqueValue (bqCode/bfCode/cwCode) chờ
 * quyết định đã trình.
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
  'Views/Ward/Index.cshtml',
  'Views/Ward/Form.cshtml',
  'Views/SysWardRoom/Index.cshtml',
  'Views/SysWardRoom/Form.cshtml',
  'Views/SysWardBed/Index.cshtml',
  'Views/SysWardBed/Form.cshtml',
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

describe('dot2606 X-02 họ Ward/SysWardRoom/SysWardBed views fields', () => {
  it('6 view gốc tồn tại và matrix có mục X-02 họ Ward', () => {
    for (const v of VIEWS) expect(existsSync(join(hospWeb, v)), v).toBe(true);
    expect(matrix).toContain(
      '## X-02 họ Ward/SysWardRoom/SysWardBed (review103, dot-2606)',
    );
    for (const v of VIEWS) expect(matrix, v).toContain(v);
  });

  it('Ward: Index keyword/cột + Form nhãn/placeholder/required khớp khu-phong', () => {
    const index = view(VIEWS[0]);
    expect(index).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Tên/Mã/Mã đầu chữ"',
    );
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Tên', 'Mã', 'Trưởng khoa', 'Y tá trưởng',
      'Kỹ thuật viên phục hồi chức năng', 'Mã đầu chữ', 'Hiệu lực',
      'Người tạo', 'Thời gian tạo', 'Sửa cuối', 'Thời gian sửa cuối',
      'Thứ tự',
    ]);
    const form = view(VIEWS[1]);
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Tên', 'Mã', 'Mã đầu chữ', 'Thứ tự', 'Trưởng khoa',
      'Y tá trưởng', 'Trưởng kỹ thuật viên phục hồi chức năng',
      'Trạng thái',
    ]);
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập tên', 'Vui lòng nhập mã', '', '', '', '', '',
    ]);
    expect(form).toMatch(
      /id="bqmc"[^>]*class="form-control required" placeholder="Vui lòng nhập tên"/,
    );
    expect(form).toMatch(
      /id="bqCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="py"[^>]*class="form-control required" placeholder=""/);
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/thanh-toan/khu-phong/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'");
    expect(p).toContain(
      "name: 'bqmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên'",
    );
    expect(p).toContain(
      "name: 'bqCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'py', label: 'Mã đầu chữ', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain("name: 'kzr_gh', label: 'Trưởng khoa', placeholder: ''");
    expect(p).toContain("name: 'hsz_gh', label: 'Y tá trưởng', placeholder: ''");
    expect(p).toContain(
      "name: 'kfzlsz_gh', label: 'Trưởng kỹ thuật viên phục hồi chức năng', placeholder: ''",
    );
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('SysWardRoom: Index keyword/cột + Form nhãn/placeholder/required khớp phong-benh', () => {
    const index = view(VIEWS[2]);
    expect(index).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Số phòng/Mã phòng/Mã khu bệnh"',
    );
    expect(gridCols(index)).toEqual([
      'Khóa chính', 'Số phòng', 'Mã phòng', 'Khu bệnh', 'Khoa',
      'Ghi chú', 'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối', 'Thứ tự',
    ]);
    const form = view(VIEWS[3]);
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Khu bệnh', 'Số phòng', 'Mã phòng', 'Khoa',
      'Ghi chú', 'Thứ tự', 'Trạng thái',
    ]);
    // bz textarea không thuộc tính placeholder; chỉ 3 placeholder.
    expect(placeholders(form)).toEqual([
      'Vui lòng nhập số phòng', 'Vui lòng nhập mã', '',
    ]);
    expect(form).toMatch(/<textarea id="bz" name="bz" class="form-control"/);
    expect(form).toMatch(
      /id="bfNo"[^>]*class="form-control required" placeholder="Vui lòng nhập số phòng"/,
    );
    expect(form).toMatch(
      /id="bfCode"[^>]*class="form-control required" placeholder="Vui lòng nhập mã"/,
    );
    expect(form).toMatch(/id="bqCode"[^>]*class="form-control required"/);
    expect(form).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/thanh-toan/phong-benh/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Số phòng/Mã phòng/Mã khu bệnh'");
    expect(p).toContain(
      "name: 'bfNo', label: 'Số phòng', required: true, placeholder: 'Vui lòng nhập số phòng'",
    );
    expect(p).toContain(
      "name: 'bfCode', label: 'Mã phòng', required: true, placeholder: 'Vui lòng nhập mã'",
    );
    expect(p).toContain(
      "name: 'bz', label: 'Ghi chú', type: 'textarea', placeholder: ''",
    );
    expect(p).toContain(
      "name: 'px', label: 'Thứ tự', type: 'number', step: '1', placeholder: ''",
    );
    expect(p).toContain(
      "name: 'bqCode', label: 'Khu bệnh', type: 'select', required: true",
    );
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });

  it('SysWardBed: Index keyword/cột phí + Form nhãn/placeholder/required khớp giuong-benh', () => {
    const index = view(VIEWS[4]);
    expect(index).toContain(
      'id="txt_keyword" type="text" class="form-control" placeholder="Mã/Tên"',
    );
    expect(gridCols(index)).toEqual([
      'cwId', 'Mã', 'Tên', 'Khu bệnh', 'Phòng bệnh', 'Loại giường bệnh',
      'Phí giường bệnh', 'Phụ thu bệnh viện theo hạng',
      'Phí điều trị phòng bệnh', 'Phí lọc không khí tiệt khuẩn y tế',
      'Hiệu lực', 'Người tạo', 'Thời gian tạo', 'Sửa cuối',
      'Thời gian sửa cuối',
    ]);
    const form = view(VIEWS[5]);
    expect(formLabels(form)).toEqual([
      'Tổ chức', 'Mã khu bệnh', 'Phòng bệnh', 'Mã', 'Tên',
      'Loại giường bệnh', 'Cấp giường bệnh', 'Hiệu lực',
    ]);
    // cwCode/cwmc không thuộc tính placeholder; khối jcbz/4 phí
    // nằm comment Razor nên không render ở Form gốc.
    expect(placeholders(form)).toEqual([]);
    expect(form).toMatch(/id="cwCode" name="cwCode" \/>/);
    expect(form).toMatch(/id="cwmc" name="cwmc" \/>/);
    const rendered = stripRazorComments(form);
    for (const n of ['jcbz', 'cwf', 'djyyjsf', 'bszlf', 'yymjkqjhf']) {
      expect(rendered).not.toContain(`id="${n}"`);
    }
    expect(form).toContain('"==Vui lòng chọn=="');
    expect(form).toMatch(/id="zt"[^>]*checked="checked"/);

    const p = src('src/app/thanh-toan/giuong-benh/page.tsx');
    expect(p).toContain("keywordPlaceholder: 'Mã/Tên'");
    expect(p).toContain(
      "name: 'cwCode', label: 'Mã', required: true, placeholder: ''",
    );
    expect(p).toContain(
      "name: 'cwmc', label: 'Tên', required: true, placeholder: ''",
    );
    // 4 phí chỉ cột lưới hideInForm đúng thứ tự Index gốc, sau
    // cwlx/cwdj và trước zt; không jcbz ở Next.
    const fees: Array<[string, string]> = [
      ['cwf', 'Phí giường bệnh'],
      ['djyyjsf', 'Phụ thu bệnh viện theo hạng'],
      ['bszlf', 'Phí điều trị phòng bệnh'],
      ['yymjkqjhf', 'Phí lọc không khí tiệt khuẩn y tế'],
    ];
    for (const [n, label] of fees) {
      expect(p).toContain(`name: '${n}', label: '${label}', hideInForm: true`);
    }
    expect(p).not.toContain("name: 'jcbz'");
    const order = ['cwlx', 'cwdj', 'cwf', 'djyyjsf', 'bszlf', 'yymjkqjhf', 'zt']
      .map((n) => p.indexOf(`name: '${n}'`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(p).toContain("{ value: '', label: '==Vui lòng chọn==' }");
    expect(p).toContain("{ value: '1', label: 'Nam' }");
    expect(p).toContain("{ value: '2', label: 'Nữ' }");
    expect(p).toContain("{ value: '3', label: 'Hỗn hợp' }");
    expect(p).toContain("name: 'zt', label: 'Hiệu lực'");
  });
});
