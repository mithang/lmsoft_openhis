import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 23 slice S3 web-base-web — a11y/form còn lại ở lưới danh mục
 * dùng chung (CatalogClient), danh sách người dùng (UsersClient) và
 * panel bác sĩ theo chức vụ (DutyDoctors); tránh họ premium S2
 * (Shell/globals/hero không đụng).
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA + mẫu HIS/EMR —
 * vòng 22 đã phủ khung duyệt server/chẩn đoán/thu phí/ủy quyền;
 * khoảng trống thật còn lại: UsersClient tải lại là gỡ cả form +
 * bảng (rows=null) nên mọi thao tác tìm/sắp xếp/lọc/chuyển trang
 * đều làm rơi tiêu điểm về body, nút xóa bộ lọc và nút thử lại
 * khoa tự gỡ khỏi DOM, lỗi khoa không gắn với ô chọn khoa, nhãn
 * nút sắp xếp không chứa chữ nhìn thấy (Label in Name);
 * CatalogClient nút xóa từ khóa tự gỡ, phân trang tới biên tự
 * disable nút đang giữ tiêu điểm, nhãn phân trang/nút dòng thiếu
 * ngữ cảnh danh mục và định danh dòng; panel bác sĩ mở mà tiêu
 * điểm không tới tiêu đề. Senior tự duyệt phạm vi chỉ nhãn trình
 * bày/tiêu điểm, không đổi nghiệp vụ, dữ liệu, route hay API;
 * (2) Review kế hoạch: chỉ ba file trên + test này; (3)
 * Development: ý định tiêu điểm chờ (pendingFocusRef) trả về
 * đúng điều khiển/dòng đếm sau khi tải xong, trả tiêu điểm khi
 * nút tự gỡ/tự disable, aria-describedby cho lỗi khoa, nhãn bắt
 * đầu đúng chữ nhìn thấy kèm ngữ cảnh dòng/danh mục, tiêu đề
 * panel nhận tiêu điểm khi mở/đổi chức vụ; (4) Testing: test
 * khóa này (đỏ trước khi sửa) + test vòng 22 + tsc phạm vi,
 * không next build/login/POST; (5) Review kết quả: đối chiếu
 * đích chạm 44px, focus-visible ocean và tương phản AA;
 * (6) Publishing: parent merge/push, worker chỉ commit nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const duty = read('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
const all = [catalog, users, duty];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 23 S3: UsersClient không rơi tiêu điểm khi tải lại gỡ cả form', () => {
  it('có ý định tiêu điểm chờ, chỉ áp khi dữ liệu đã về, tải đầu không cướp', () => {
    expect(users).toContain('pendingFocusRef');
    expect(users).toContain('if (rows === null || !pendingFocusRef.current) return;');
    expect(users).toContain('pendingFocusRef.current = null;');
    expect(users).toContain('countRef.current?.focus();');
    expect(users).toContain('tabIndex={-1}');
    expect(users).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('tìm kiếm/chuyển trang về dòng đếm, lọc/sắp xếp/số dòng về đúng điều khiển', () => {
    expect(users).toContain("pendingFocusRef.current = 'count';");
    expect(users).toContain("pendingFocusRef.current = 'dept';");
    expect(users).toContain("pendingFocusRef.current = 'sort';");
    expect(users).toContain("pendingFocusRef.current = 'pageSize';");
    expect(users).toContain("pendingFocusRef.current = 'search';");
    expect(users).toContain('if (appliedKeyword === keyword && page === 1) countRef.current?.focus();');
    expect(users).toContain('ref={searchInputRef}');
    expect(users).toContain('ref={deptSelectRef}');
    expect(users).toContain('ref={sortButtonRef}');
    expect(users).toContain('ref={pageSizeSelectRef}');
    expect(users).toContain('ref={countRef}');
  });
  it('nút thử lại khoa tự gỡ thì trả tiêu điểm về ô chọn khoa', () => {
    expect(users).toContain('deptSelectRef.current?.focus();');
    expect(users).toContain(
      'aria-label="Thử lại khoa — tải lại danh sách khoa cho bộ lọc người dùng"',
    );
  });
});

describe('vòng 23 S3: lỗi khoa gắn đúng trường và nhãn chứa chữ nhìn thấy', () => {
  it('ô chọn khoa mô tả bởi thông báo lỗi khoa qua aria-describedby', () => {
    expect(users).toContain(
      "aria-describedby={deptOptionsError ? 'nguoi-dung-dept-error' : undefined}",
    );
    expect(users).toContain('id="nguoi-dung-dept-error" role="alert"');
  });
  it('nhãn nút sắp xếp bắt đầu đúng chữ nhìn thấy kèm chiều hiện tại', () => {
    expect(users).toContain(
      "aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'} — sắp xếp danh sách người dùng, bấm để đổi chiều sắp xếp`}",
    );
  });
  it('phân trang người dùng nêu trang đích và ngữ cảnh, nhãn chữ không aria-current (vòng 47 S2)', () => {
    expect(users).toContain('aria-label="Phân trang danh sách người dùng"');
    expect(users).toContain('<span>Trang {page} / {totalPages}');
    expect(users).not.toContain('aria-current="page"');
    expect(users).toContain(
      '`Trang trước, tới trang ${page - 1} — danh sách người dùng`', // vòng 33 S2: nhãn biên riêng
    );
    expect(users).toContain(
      '`Trang sau, tới trang ${page + 1} — danh sách người dùng`', // vòng 33 S2
    );
  });
  it('nút/liên kết người dùng có viền focus-visible mẫu 3 #003087, không chỉ vòng', () => {
    expect(users).not.toContain('focus-visible:outline-none');
    expect(users).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });
});

describe('vòng 23 S3: CatalogClient xóa từ khóa/phân trang biên giữ tiêu điểm', () => {
  it('xóa từ khóa trả tiêu điểm về ô tìm, nhãn nêu danh mục', () => {
    expect(catalog).toContain('searchInputRef.current?.focus();');
    expect(catalog).toContain('ref={searchInputRef}');
    expect(catalog).toContain('aria-label={`Xóa từ khóa tìm kiếm ${caption}`}');
    expect(catalog).toContain('aria-label={`${searchPlaceholder} — ${caption}`}');
  });
  it('phân trang tới biên về dòng trạng thái trang, trang giữa giữ nút', () => {
    expect(catalog).toContain('function gotoPage(next: number)');
    expect(catalog).toContain('if (next <= 1 || next >= totalPages)');
    expect(catalog).toContain('pageStatusRef.current?.focus();');
    expect(catalog).toContain('ref={pageStatusRef}');
    expect(catalog).toContain('role="status" aria-live="polite"');
    expect(catalog).not.toContain('aria-current="page"'); // vòng 47 S2
    expect(catalog).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('nhãn phân trang và nút dòng nêu ngữ cảnh danh mục + định danh dòng', () => {
    expect(catalog).toContain('aria-label={`Phân trang ${caption}`}');
    expect(catalog).toContain(
      '`Trang trước, tới trang ${safePage - 1} — ${caption}`', // vòng 33 S2
    );
    expect(catalog).toContain(
      '`Trang sau, tới trang ${safePage + 1} — ${caption}`', // vòng 33 S2
    );
    // Định danh dòng lấy hai khóa đầu (tên + mã), không chỉ mã đầu tiên.
    expect(catalog).toContain('searchKeys.slice(0, 2)');
    expect(catalog).toContain(
      "aria-label={`${selectLabel} ${caption}${identity ? ` ${identity}` : ''}`}",
    );
  });
});

describe('vòng 23 S3: panel bác sĩ theo chức vụ nhận tiêu điểm khi mở', () => {
  it('tiêu đề panel là điểm tiêu điểm chương trình, vùng gắn aria-labelledby', () => {
    expect(duty).toContain('headingRef.current?.focus();');
    expect(duty).toContain('ref={headingRef}');
    expect(duty).toContain('id="duty-doctors-heading"');
    expect(duty).toContain('aria-labelledby="duty-doctors-heading"');
    expect(duty).toContain('tabIndex={-1}');
    expect(duty).not.toMatch(/tabIndex=\{[1-9]/);
    expect(duty).toContain(
      'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });
});

describe('vòng 23 S3 (cập nhật vòng 38): đích chạm 44px và tương phản AA mẫu 3', () => {
  it('mọi file sửa giữ đích chạm tối thiểu 44px cho điều khiển', () => {
    for (const src of [catalog, users]) {
      expect(src).toContain('min-h-[44px] min-w-[44px]');
    }
    expect(duty).toContain('min-h-[44px]');
  });
  it('chữ mẫu 3/đỏ trạng thái đạt AA 4.5:1, viền tiêu điểm đạt 3:1', () => {
    // Token mẫu 3 trong globals.css: một xanh #003087, chữ phụ
    // #4c6272, nền #f0f4f5 (vòng 38 S4 bỏ bảng màu ocean cũ).
    expect(contrast('#4c6272', '#f0f4f5')).toBeGreaterThanOrEqual(4.5); // muted/bg
    expect(contrast('#4c6272', '#ffffff')).toBeGreaterThanOrEqual(4.5); // muted/trắng
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5); // xanh/trắng
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5); // trắng/xanh
    expect(contrast('#003087', '#f0f4f5')).toBeGreaterThanOrEqual(4.5); // xanh/nền xám
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5); // red-700/trắng
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // red-800/red-50
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(3); // viền focus
    expect(contrast('#003087', '#f0f4f5')).toBeGreaterThanOrEqual(3);
  });
  it('không file nào dùng tabIndex dương', () => {
    for (const src of all) expect(src).not.toMatch(/tabIndex=\{[1-9]/);
  });
});
