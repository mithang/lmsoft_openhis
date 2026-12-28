import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STAFF_EXPORT_COLS } from '@/lib/staff-export';

/**
 * dot-2560 review87 slice3 (X-02): đối chiếu field/label/validation
 * từng view cho họ Staff — họ nhiều view nhất của HOSP.Web (8 view:
 * Index/Form/Details/Selector/Duties/WardInfo/ConsultInfo/
 * ExcelExportChooseColumns, ngang họ User). Quét gốc .cshtml thật +
 * trang Next /to-chuc/nhan-vien, không chép số từ matrix.
 *
 * Lệch thật sửa ở dot này (page.tsx họ Staff): keywordPlaceholder
 * lưới quản trị + placeholder Họ tên/Mã nhân viên đúng
 * nguyên văn gốc (trước: mặc định 'Tìm theo mã / tên' và placeholder
 * trùng nhãn), placeholder rỗng cho Mã đầu chữ/Thứ tự như gốc.
 * Residual có chủ đích ghi trong docs/views-matrix.md mục Staff:
 * OrganizeId ép org phiên (không field form), Gender trống+bắt buộc
 * (gốc mặc định Nam — fail-open, không replicate), gjybdm ẩn cột
 * (nhạy cảm, dot-1383), audit Index/Details chưa hiện cột
 * (dot-1373 loại trừ), py/DepartmentCode hiện cột dù grid gốc
 * không/hidden (khóa dot-1405), Details không tự promote.
 */

const appRoot = join(__dirname, '..', '..');
const repoRoot = join(appRoot, '..', '..', '..');
const staffViews = join(
  repoRoot,
  'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/Staff',
);
const view = (name: string) => readFileSync(join(staffViews, name), 'utf8');
const page = readFileSync(
  join(appRoot, 'src/app/to-chuc/nhan-vien/page.tsx'),
  'utf8',
);
const relations = readFileSync(
  join(appRoot, 'src/app/to-chuc/nhan-vien/staff-relations.ts'),
  'utf8',
);
const relationsClient = readFileSync(
  join(appRoot, 'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx'),
  'utf8',
);
const exportTools = readFileSync(
  join(appRoot, 'src/components/BaseDot160Tools.tsx'),
  'utf8',
);
const matrix = readFileSync(join(appRoot, 'docs/views-matrix.md'), 'utf8');

const VIEWS = [
  'Index.cshtml',
  'Form.cshtml',
  'Details.cshtml',
  'Selector.cshtml',
  'Duties.cshtml',
  'WardInfo.cshtml',
  'ConsultInfo.cshtml',
  'ExcelExportChooseColumns.cshtml',
];

/** Nhãn formTitle gốc theo thứ tự xuất hiện (bỏ dấu * required, ':'). */
function formLabels(cshtml: string): string[] {
  return [...cshtml.matchAll(/class="formTitle"[^>]*>([\s\S]*?)<\/th>/g)].map(
    (m) =>
      m[1]
        .replace(/<[^>]+>/g, '')
        .replace(/\*/g, '')
        .trim()
        .replace(/:$/, ''),
  );
}

describe('dot-2560 X-02 họ Staff 8 view field/label/validation', () => {
  it('đủ 8 view gốc và matrix có mục đối chiếu họ Staff', () => {
    for (const name of VIEWS) expect(view(name).length, name).toBeGreaterThan(0);
    expect(matrix).toContain('## X-02 họ Staff (review87, dot-2560)');
    for (const name of VIEWS) {
      expect(matrix, `matrix thiếu ${name}`).toContain(`Staff/${name}`);
    }
  });

  it('Form gốc: nhãn + required + placeholder khớp config Next', () => {
    const form = view('Form.cshtml');
    // Nhãn gốc (trừ Tổ chức ép phiên, Tùy chọn/Xem trước chữ ký là
    // nhóm/ảnh) phải có nhãn field Next tương ứng.
    const labels = formLabels(form);
    for (const label of [
      'Tổ chức',
      'Khoa',
      'Họ tên',
      'Giới tính',
      'Mã nhân viên',
      'Loại phục hồi chức năng',
      'Loại giấy tờ',
      'Số giấy tờ',
      'Chức danh',
      'Ảnh đại diện',
      'Điện thoại',
      'Ngày sinh',
      'WeChat',
      'Email',
      'Mã đầu chữ',
      'Quyền mẫu',
      'Thứ tự',
      'Mã bác sĩ quốc gia',
      'BIEmail',
      'Mã chứng chỉ hành nghề bác sĩ',
      'Ghi chú',
    ]) {
      expect(labels, `gốc thiếu nhãn ${label}`).toContain(label);
      if (label !== 'Tổ chức') {
        expect(page, `Next thiếu nhãn ${label}`).toContain(`label: '${label}'`);
      }
    }
    // Required gốc: OrganizeId/Name/gh/zjlx/py có dấu *, Gender
    // class required; Next required đúng Name/gh/zjlx/py/Gender
    // (OrganizeId ép org phiên phía BFF, không field form).
    for (const name of ['Name', 'gh', 'py', 'zjlx', 'Gender']) {
      expect(page, `${name} phải required`).toMatch(
        new RegExp(`name: '${name}'[^}]*required: true`),
      );
    }
    // dot-2856: OrganizeId chi o detailsExtraFields chi-doc
    // (dot-2852 A442), van khong vao fields Form/payload.
    expect(page).toContain("detailsExtraFields: [{ name: 'OrganizeId'");
    expect(page.slice(page.indexOf('fields: ['))).not.toContain(
      "{ name: 'OrganizeId'",
    );
    // Placeholder nguyên văn gốc Form/Details.
    for (const ph of ['Vui lòng nhập họ tên', 'Vui lòng nhập mã nhân viên']) {
      expect(form).toContain(`placeholder="${ph}"`);
      expect(page, `Next thiếu placeholder ${ph}`).toContain(
        `placeholder: '${ph}'`,
      );
    }
    // zjh gốc placeholder "Vui lòng nhập số giấy tờ" nhưng khai field
    // bị khóa chuỗi nguyên văn dot-1462 (ngoài scope test mới slice
    // này) — residual ghi trong matrix, không phá khóa cũ.
    expect(form).toContain('placeholder="Vui lòng nhập số giấy tờ"');
    // py/px gốc placeholder="" — Next không hiện placeholder trùng nhãn.
    expect(page).toMatch(/name: 'py'[^}]*placeholder: ''/);
    expect(page).toMatch(/name: 'px'[^}]*placeholder: ''/);
    // Gender fail-closed: option rỗng + required, không mặc định Nam
    // như select gốc (option đầu true, không option rỗng).
    expect(form).toContain('<option value="true">Nam</option>');
    expect(page).toContain("{ value: '', label: '==Vui lòng chọn==' }, { value: 'true', label: 'Nam' }");
    expect(page).not.toMatch(/name: 'Gender'[^}]*defaultValue/);
  });

  it('Index gốc: keyword placeholder + cột lưới khớp/residual ghi rõ', () => {
    const index = view('Index.cshtml');
    expect(index).toContain('placeholder="Họ tên/Mã nhân viên/Điện thoại"');
    expect(page).toContain(
      "keywordPlaceholder: 'Họ tên/Mã nhân viên/Điện thoại'",
    );
    // Cột grid gốc hiện ở Next (nhãn field) trừ residual đã ghi.
    for (const label of [
      'Mã nhân viên',
      'Họ tên',
      'Giới tính',
      'Chức danh',
      'Loại phục hồi chức năng',
      'Điện thoại',
      'Vị trí nhân viên',
      'Tên cơ sở',
      'Tên khoa',
      'Ghi chú',
      'Hiệu lực',
      'Thứ tự',
    ]) {
      expect(index, `grid gốc thiếu ${label}`).toMatch(new RegExp(`label: ['"]${label}['"]`));
      expect(page, `Next thiếu cột ${label}`).toContain(`label: '${label}'`);
    }
    // Residual audit + gjybdm + py/DepartmentCode phải ghi trong matrix.
    for (const residual of [
      'CreatorCode/CreateTime/LastModifierCode/LastModifyTime',
      'gjybdm',
      'DepartmentCode',
    ]) {
      expect(matrix, `matrix thiếu residual ${residual}`).toContain(residual);
    }
    expect(page).toMatch(/name: 'gjybdm'[^}]*hideInTable: true/);
  });

  it('Details gốc: nhãn audit + Khoa required lệch Form, ghi residual', () => {
    const details = view('Details.cshtml');
    for (const label of ['Cơ sở', 'Người tạo', 'Thời gian tạo', 'Người sửa', 'Thời gian sửa']) {
      expect(formLabels(details)).toContain(label);
    }
    // Details DepartmentCode class required trong khi Form không —
    // Next giữ tùy chọn như Form/BFF, matrix ghi rõ, không promote.
    expect(details).toMatch(/id="DepartmentCode"[^>]*class="form-control required"/);
    expect(view('Form.cshtml')).toMatch(
      /id="DepartmentCode"[^>]*class="form-control"/,
    );
    expect(page).not.toMatch(/name: 'DepartmentCode'[^}]*required: true/);
    expect(matrix).toContain('Details');
  });

  it('Selector/Duties/WardInfo/ConsultInfo: validation + list field khớp', () => {
    const selector = view('Selector.cshtml');
    expect(selector).toContain("single == 'true' && treeSeleData.length != 1");
    expect(selector).toContain('Chọn tối đa một bản ghi');
    // Next: select nhân viên đơn (một giá trị) trong panel quan hệ.
    expect(relationsClient).toContain('data-testid="staff-relations-staff"');
    const cases: Array<[string, string, string, string]> = [
      ['Duties.cshtml', 'Vị trí nhân viên', 'dutyList', 'Staff_UpdateStaffDuty'],
      ['WardInfo.cshtml', 'Thông tin khu bệnh', 'wardList', 'Staff_UpdateStaffWard'],
      ['ConsultInfo.cshtml', 'Thông tin phòng khám', 'zsCode', 'Staff_UpdateStaffConsult'],
    ];
    for (const [file, title, listField, action] of cases) {
      expect(view(file)).toContain(`postData["${listField}"]`);
      expect(relations).toContain(`title: '${title}'`);
      expect(relations).toContain(`listField: '${listField}'`);
      expect(relations).toContain(`writeAction: '${action}'`);
    }
  });

  it('ExcelExportChooseColumns: cột/nhãn chọn khớp STAFF_EXPORT_COLS', () => {
    const excel = view('ExcelExportChooseColumns.cshtml');
    expect(excel).toContain('Chọn tất cả');
    expect(excel).toContain('Bao gồm điều kiện lọc');
    expect(exportTools).toContain('Chọn tất cả');
    expect(exportTools).toContain('Bao gồm điều kiện lọc');
    // Heading xuất = colModel gridop trong Index gốc.
    const index = view('Index.cshtml');
    for (const col of STAFF_EXPORT_COLS) {
      expect(index, `gridop gốc thiếu cột ${col.Name}`).toMatch(
        new RegExp(`name: ['"]${col.Name}['"]`),
      );
      expect(index).toMatch(new RegExp(`label: ['"]${col.Heading}['"]`));
    }
    expect(STAFF_EXPORT_COLS).toHaveLength(16);
  });
});
