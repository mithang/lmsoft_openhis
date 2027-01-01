import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 38 — S3 tiếp cận (a11y), nền b9d68d8af, phạm vi tầng
 * trang src/app/ (UsersClient của /nguoi-dung); không chạm
 * components/ (S2 giữ), src/lib/, globals.css, Shell.tsx, HO71.
 *
 * Khuyết thật còn lại ở tầng trang này:
 * (1) Vùng sống chỉ mount kèm nội dung: lỗi danh sách khoa
 *     (role="alert"), cảnh báo khoa bị cắt ở 1000 người dùng
 *     (role="status"), cảnh báo từ khóa đã sửa nhưng chưa tìm
 *     (role="status") và dòng "Đang tải lại…" (role="status")
 *     đều chèn vào DOM cùng lúc với chữ — trình đọc màn hình
 *     không thông báo tin cậy vùng sống mới xuất hiện (mẫu đã
 *     sửa ở TinNhanClient r31, DrgGroupForm/SysConfigClient r36,
 *     OrgSwitchList/SsoAdminGrids r37; họ người dùng còn sót).
 *     Phải luôn mounted, trống thì sr-only, chữ đổi trong vùng
 *     đã hiện diện. Nút tải lại khoa tách khỏi vùng alert (phần
 *     tử tương tác không nằm trong vùng sống).
 * (2) Focus rơi về body khi thử lại khoa: bấm "Tải lại danh
 *     sách khoa" xóa lỗi ngay đầu loadDeptOptions nên chính nút
 *     đang focus bị tháo khỏi DOM. Đưa focus về ô chọn Khoa
 *     (điều khiển liên quan, luôn hiện diện) trước khi tải lại,
 *     như retryLoad ở chi tiết người dùng trả focus về tiêu đề.
 * (3) Label in Name (WCAG 2.5.3): nút sắp xếp hiện chữ
 *     "Tài khoản: A → Z" nhưng aria-label cũ bắt đầu
 *     "Sắp xếp tài khoản…" — chữ nhìn thấy không nằm trong tên
 *     truy cập, điều khiển bằng giọng nói nói đúng chữ trên nút
 *     không khớp. Tên mới bắt đầu bằng đúng chữ đang hiện.
 *     Liên kết mã tài khoản trong bảng hiện mã tài khoản nhưng
 *     tên truy cập cũ bắt đầu "Xem chi tiết…" và trùng hệt tên
 *     liên kết "Xem chi tiết" cùng dòng; tên mới bắt đầu bằng
 *     mã đang hiện rồi mới tới ngữ cảnh.
 * (4) Tên truy cập thiếu ngữ cảnh / tên rỗng: người dùng không
 *     có tên (text() trả "—") làm tên liên kết thành
 *     "Xem chi tiết người dùng — (mã)" — dấu gạch bị đọc thành
 *     dấu gạch, không phân biệt được người; lùi về "Chưa có tên"
 *     như cây chọn người dùng. Nút gửi biểu mẫu chỉ tên
 *     "Tìm kiếm" trần trong danh sách điều khiển; thêm ngữ cảnh
 *     "Tìm kiếm người dùng" (vẫn bắt đầu bằng chữ đang hiện).
 * (5) Ô nhập thiếu name (WCAG 1.3.5, mẫu r37): ô từ khóa, ô
 *     chọn khoa và ô số dòng/trang chưa có name nên trình duyệt
 *     khó nhận diện mục đích ô; đặt name riêng từng ô, giữ
 *     autoComplete="off" của ô từ khóa.
 *
 * Không đổi endpoint/payload/điều kiện lọc/phân trang/khóa
 * aria-disabled/aria-busy, chữ nhìn thấy giữ nguyên. Assertion
 * cũ bị thay thế có chủ đích, parent cập nhật khi merge ngữ
 * nghĩa: mrqc-r2-s3 khóa aria-label cũ của nút sắp xếp và liên
 * kết dòng (tên mới chứa chữ nhìn thấy ở đầu, người có tên giữ
 * nguyên phần tên/mã; test này đã đỏ sẵn trên nền ở assertion
 * lớp chữ liên kết tài khoản); mrqc-r3-s3 khóa ROW_LABEL cũ
 * xuất hiện 2 lần và <span role="alert"> của lỗi khoa (liên
 * kết "Xem chi tiết" giữ nguyên mẫu tên, chỉ thêm lùi "Chưa
 * có tên" khi tên rỗng, liên kết mã tài khoản đổi tiền tố, và
 * vùng alert nay là p luôn mounted). Đo trên nền ở bộ liên
 * quan (r2/r3/r16/dot1592/dot2033/users-dot111): 4 test đỏ
 * sẵn không liên quan; sau sửa thêm đúng 2 test r3 trên đỏ.
 * Trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED trong
 * VM — không nhận đã kiểm bằng screen reader, không giả PASS;
 * test chỉ khóa cấu trúc ARIA/tên truy cập/focus trong mã.
 * Residual: khối lỗi danh sách chứa nút Thử lại của ErrorState
 * dùng chung (packages/ui-web, ngoài phạm vi tầng trang) vẫn
 * mount có điều kiện và focus thử lại ở đó chưa được trả —
 * như r36/r37 đã ghi, chờ vòng được sửa component dùng chung.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

describe('MRQC r38 S3 a11y — UsersClient vùng sống luôn mounted', () => {
  it('lỗi khoa: p role="alert" luôn mounted, trống sr-only, nút thử lại ngoài vùng sống', () => {
    expect(users).not.toContain('<span role="alert">');
    expect(users).toContain("className={deptError ? 'mb-2 break-words text-sm text-red-700' : 'sr-only'}");
    expect(users).toContain('role="alert" data-testid="nguoi-dung-dept-error"');
    expect(users).toContain('Chưa tải đủ danh sách khoa.');
    expect(users).toContain('data-testid="nguoi-dung-dept-retry"');
  });

  it('khoa bị cắt + từ khóa chưa tìm: p role="status" luôn mounted, trống sr-only', () => {
    expect(users).not.toContain(') : deptTruncated ? (');
    expect(users).toContain("className={!deptError && deptTruncated ? 'mb-2 text-sm text-slate-600' : 'sr-only'}");
    expect(users).toContain('Danh sách khoa để lọc chỉ lấy từ 1000 người dùng đầu tiên');
    expect(users).not.toContain('{keywordChanged && !loading ? (');
    expect(users).toContain(
      "className={keywordChanged && !loading ? 'mb-2 break-words text-sm text-slate-600' : 'sr-only'}",
    );
    expect(users).toContain('Từ khóa trên biểu mẫu đã thay đổi nhưng chưa được tìm');
  });

  it('đang tải lại: p role="status" luôn mounted trong nhánh bảng, trống sr-only khi rảnh', () => {
    expect(users).not.toContain('{loading ? (\n            <p className="mb-2 text-sm text-slate-600" role="status" data-testid="nguoi-dung-reloading">');
    expect(users).toContain("className={loading ? 'mb-2 text-sm text-slate-600' : 'sr-only'}");
    expect(users).toContain('role="status" data-testid="nguoi-dung-reloading"');
    expect(users).toContain(
      "'Đang tải lại… Bảng bên dưới là kết quả của lần tải trước, chưa phải điều kiện đang yêu cầu.'",
    );
  });
});

describe('MRQC r38 S3 a11y — UsersClient focus thử lại khoa không rơi về body', () => {
  it('ô chọn Khoa có ref và nút thử lại đưa focus về đó trước khi tải lại', () => {
    expect(users).toContain('const deptSelectRef = useRef<HTMLSelectElement>(null);');
    expect(users).toContain('ref={deptSelectRef}');
    expect(users).toContain('deptSelectRef.current?.focus();');
    expect(users).toContain('void loadDeptOptions();');
  });
});

describe('MRQC r38 S3 a11y — UsersClient Label-in-Name + tên có ngữ cảnh', () => {
  it('nút sắp xếp: tên truy cập bắt đầu bằng chữ đang hiện "Tài khoản: A → Z"', () => {
    expect(users).toContain(
      "aria-label={`Tài khoản: ${order === 'asc' ? 'A → Z' : 'Z → A'}, sắp xếp tài khoản ${order === 'asc' ? 'tăng dần A đến Z' : 'giảm dần Z đến A'}, bấm để đổi chiều sắp xếp`}",
    );
    expect(users).toContain("Tài khoản: {order === 'asc' ? 'A → Z' : 'Z → A'}");
  });

  it('liên kết mã tài khoản bắt đầu bằng mã đang hiện, khác tên liên kết Xem chi tiết', () => {
    expect(users).toContain(
      'aria-label={`${trimmedCode(r.account)} — xem chi tiết người dùng ${userDisplayName(r)}`}',
    );
    expect(users).toContain(
      'aria-label={`Xem chi tiết người dùng ${userDisplayName(r)} (${trimmedCode(r.account)})`}',
    );
  });

  it('người không có tên lùi về "Chưa có tên" thay vì dấu gạch trong tên truy cập', () => {
    expect(users).toContain('function userDisplayName(row: UserRow): string {');
    expect(users).toContain("return name === '—' ? 'Chưa có tên' : name;");
    expect(users).not.toContain('Xem chi tiết người dùng ${text(r.name)}');
  });

  it('nút gửi biểu mẫu tên "Tìm kiếm người dùng", chữ nhìn thấy giữ nguyên', () => {
    expect(users).toContain('aria-label="Tìm kiếm người dùng"');
    expect(users).toContain('data-testid="nguoi-dung-search-btn"');
  });
});

describe('MRQC r38 S3 a11y — UsersClient name cho ô nhập', () => {
  it('ô từ khóa/chọn khoa/số dòng có name riêng, giữ autoComplete="off"', () => {
    expect(users).toContain('name="nguoi-dung-keyword"');
    expect(users).toContain('name="nguoi-dung-department"');
    expect(users).toContain('name="nguoi-dung-page-size"');
    expect(users).toContain('autoComplete="off"');
  });

  it('regression: aria-disabled phân trang, đếm role="status", chặn trang giữ nguyên', () => {
    expect(users).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(users).toContain('aria-disabled={loading || page >= totalPages || undefined}');
    expect(users).toContain('role="status" data-testid="nguoi-dung-count"');
    expect(users).not.toMatch(/\sdisabled=\{/);
  });
});
