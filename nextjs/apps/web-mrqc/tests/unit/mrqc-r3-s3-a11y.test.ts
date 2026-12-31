import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 3 — S3 tiếp cận (a11y) trang còn sót trong src/app
 * (không globals.css/components/lib/docs). Khuyết thật còn lại sau
 * vòng 1–2 S3 (đo trên nền 3f5c65fa3):
 * (1) role="alert" đặt trên <main> trang lỗi ghi đè landmark main
 *     và biến toàn trang (kể cả liên kết) thành vùng cảnh báo;
 *     liên kết "Về trang tổng quan" ở đó cũng thiếu focus-visible.
 * (2) Thiếu vòng focus-visible mẫu 3: nút sắp xếp + 2 nút phân
 *     trang ở /nguoi-dung, liên kết quay lại cuối trang chi tiết
 *     người dùng (đích chạm đã đủ 44px từ vòng trước).
 * (3) Liên kết mã tài khoản từng dòng ở /nguoi-dung chỉ đọc mã
 *     trần, không biết của ai/đi đâu, trong khi liên kết "Xem chi
 *     tiết" cùng đích đã có tên riêng theo dòng từ vòng 2 — hai
 *     liên kết cùng đích phải cùng tên truy cập; tiêu đề cột thao
 *     tác để trống '' nên trình đọc màn hình không gắn được cột.
 * (4) Phân trang /nguoi-dung nằm trong <p> không phải landmark
 *     điều hướng, tên nút "Trang trước/sau" không nói thuộc danh
 *     sách nào/tới trang mấy; tổng số kết quả không phải vùng
 *     sống nên tìm xong trình đọc màn hình không được báo; nút
 *     "Tải lại danh sách khoa" nằm trong role="alert" (nội dung
 *     tương tác trong cảnh báo); biểu mẫu tìm người dùng/trang
 *     chủ thiếu tên landmark tìm kiếm, ô tìm chưa khai
 *     type="search"/enterKeyHint cho bàn phím di động.
 * (5) Liên kết mô-đun trang chủ không kèm trạng thái dữ liệu
 *     trong tên truy cập (danh sách liên kết không phân biệt được
 *     mô-đun ghi thật); dấu "✓" trong cột hiệu lực bị đọc thành
 *     ký tự trang trí thay vì ẩn khỏi trình đọc màn hình.
 * (6) Vai trò đang giữ ở chi tiết người dùng tải bất đồng bộ
 *     nhưng lỗi/đang tải không phải vùng sống.
 * Nút sắp xếp tài khoản không gắn aria-pressed: nhãn đã báo chiều
 * hiện tại + cách đổi, đây là hành động đổi thứ tự chứ không phải
 * nút bật/tắt; src/app không có disclosure nào cần aria-expanded
 * (toggle/expanded nằm ở components, ngoài phạm vi vòng này).
 * Sửa tối thiểu theo mẫu 3: xanh đậm #003087 + trắng, vòng
 * focus-visible 2px #003087, vùng chạm tối thiểu 44px, nhãn
 * tiếng Việt có dấu. Không đổi nghiệp vụ/payload/điều hướng/testid.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const errorPage = read('src/app/error.tsx');
const home = read('src/app/page.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');
const userDetail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';
const ROW_LABEL = 'aria-label={`Xem chi tiết người dùng ${text(r.name)} (${trimmedCode(r.account)})`}';

describe('MRQC r3 S3 a11y — trang còn sót trong src/app', () => {
  it('trang lỗi: main giữ landmark (không role alert), liên kết về tổng quan 44px + focus mẫu 3', () => {
    expect(errorPage).not.toContain('role="alert"');
    expect(errorPage).toContain(
      `className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 ${FOCUS}"`,
    );
  });

  it('người dùng + chi tiết: sắp xếp/phân trang/quay lại đều có focus-visible một xanh mẫu 3', () => {
    // Sắp xếp, trang trước, trang sau, xem chi tiết (đã có từ vòng 2).
    expect(users.match(new RegExp(`hover:bg-slate-100 ${FOCUS.replace(/[[\]]/g, '\\$&')}`, 'g'))?.length).toBe(4);
    expect(userDetail).toContain(
      `className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 ${FOCUS}"`,
    );
  });

  it('liên kết mã tài khoản cùng tên truy cập theo dòng với Xem chi tiết; cột thao tác có tiêu đề', () => {
    expect(users.split(ROW_LABEL).length - 1).toBe(2);
    expect(users).toContain("header: 'Thao tác'");
    expect(users).not.toContain("header: ''");
  });

  it('phân trang người dùng là landmark điều hướng, tên nút rõ danh sách + trang đích', () => {
    expect(users).toMatch(/<nav[^>]*aria-label="Phân trang danh sách người dùng"[^>]*data-testid="nguoi-dung-pagination"/);
    expect(users).toContain(
      "aria-label={page > 1 ? `Trang trước danh sách người dùng, tới trang ${page - 1}` : 'Trang trước danh sách người dùng'}",
    );
    expect(users).toContain(
      "aria-label={page < totalPages ? `Trang sau danh sách người dùng, tới trang ${page + 1}` : 'Trang sau danh sách người dùng'}",
    );
  });

  it('tổng số kết quả là vùng sống; nút tải lại khoa nằm ngoài role alert; biểu mẫu có tên tìm kiếm', () => {
    expect(users).toContain('role="status" data-testid="nguoi-dung-count"');
    expect(users).toContain('<span role="alert">');
    expect(users).not.toContain('className="mb-2 text-sm text-red-700" role="alert"');
    expect(users).toContain('role="search"');
    expect(users).toContain('aria-label="Tìm kiếm người dùng"');
  });

  it('trang chủ: biểu mẫu tìm kiếm có tên, liên kết mô-đun kèm trạng thái, dấu ✓ ẩn khỏi trình đọc', () => {
    expect(home).toContain('aria-label="Tìm kiếm cách dùng thuốc"');
    expect(home).toContain('aria-label={`${m.name} — trạng thái ${m.status.toLowerCase()}`}');
    expect(home).toContain('<span aria-hidden="true">✓ </span>Hiệu lực');
    expect(home).not.toContain("'✓ Hiệu lực'");
  });

  it('ô tìm kiếm khai type search + enterKeyHint (người dùng, trang chủ)', () => {
    for (const src of [users, home]) {
      expect(src).toContain('type="search"');
      expect(src).toContain('enterKeyHint="search"');
      expect(src).toContain('autoComplete="off"');
    }
  });

  it('chi tiết người dùng: lỗi/đang tải vai trò là vùng sống', () => {
    expect(userDetail).toContain('<span role="alert">Chưa tải được vai trò:');
    expect(userDetail).toContain('<span role="status">Đang tải vai trò…</span>');
  });
});
