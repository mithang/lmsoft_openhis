import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 28 slice S4 web-base-web — accessibility/form.
 * Quy trình sáu bước: (1) Planning: rà soát WCAG 2.2 AA (2.4.3
 * thứ tự tiêu điểm, 2.4.7 tiêu điểm nhìn thấy, 3.3.1 nhận diện
 * lỗi, 4.1.3 thông báo trạng thái, 2.5.8 đích chạm, 1.4.3 tương
 * phản) trên họ còn lỗi sau vòng 27 S3: nút hành động tự vô hiệu
 * bằng thuộc tính disabled gốc ngay khi đang giữ tiêu điểm —
 * Tải lại dữ liệu khởi tạo (ClientsDataPanel), Đăng xuất
 * (LogoutButton) và Đăng nhập (LoginForm qua AppButton loading).
 * Trình duyệt gỡ tiêu điểm khỏi nút bị vô hiệu, tiêu điểm rơi về
 * đầu trang trong lúc chờ; khi lỗi kết quả hiện ra (role=alert
 * không nhận tiêu điểm được) người dùng bàn phím vẫn ở đầu
 * trang, còn lỗi máy chủ đăng nhập lại gắn aria-describedby vào
 * cả hai trường dù không trường nào aria-invalid, nên trình đọc
 * màn hình đọc lỗi như mô tả của cả tên đăng nhập lẫn mật khẩu.
 * Mẫu sửa đã chốt ở vòng 25 S4b (BaseDot160Tools): aria-disabled
 * + handler tự chặn đúng điều kiện cũ, tiêu điểm ở yên trên nút;
 * lỗi kết quả nhận tiêu điểm qua vùng tabIndex -1.
 * Senior tự duyệt: chỉ sửa quản lý tiêu điểm/nhãn ở ba component
 * trên, không đổi nghiệp vụ/API/route/data-testid, không sửa
 * gói dùng chung ui-web, không tabIndex dương, tránh Shell/
 * globals/trang chủ của slice premium. DOD: test đỏ trước,
 * targeted xanh, tsc phạm vi xanh, đích chạm ≥44px và tương
 * phản AA khóa bằng test, tiếng Việt có dấu.
 * (2) Review kế hoạch: phạm vi 3 file mã + test này + 2 test cũ
 * khóa chuỗi bị thay (vòng 17 mô tả lỗi, dot1966 nút đăng xuất)
 * + tài liệu, không chồng slice khác. (3) Development như trên.
 * (4) Testing: test này + a11y vòng 22/25/27 + dot1945/dot1966/
 * vòng 17 liên quan + tsc phạm vi, không build/login/POST.
 * (5) Review kết quả: đối chiếu khóa gửi lặp, nhãn, 44px, AA.
 * (6) Publishing: parent merge/push, worker chỉ commit trên
 * nhánh dot-r28-baseweb-s4-a11y, không merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
 * trong slice này — chỉ khóa logic tiêu điểm/nhãn bằng test đơn
 * vị và đọc mã; web-checker live của vòng cần xác nhận bằng bàn
 * phím thật (tiêu điểm ở yên khi tải lại/đăng xuất/đăng nhập,
 * lỗi kết quả nhận tiêu điểm).
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const clients = read('src/components/ClientsDataPanel.tsx');
const logout = read('src/components/LogoutButton.tsx');
const login = read('src/components/LoginForm.tsx');
const appButton = readFileSync(
  join(appRoot, '..', '..', 'packages', 'ui-web', 'src', 'AppButton.tsx'),
  'utf8',
);

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 28 S4: nút tải lại dữ liệu khởi tạo giữ tiêu điểm', () => {
  it('không tự vô hiệu bằng disabled gốc, dùng aria-disabled + guard đúng điều kiện cũ', () => {
    expect(clients).not.toContain(' disabled={loading}');
    expect(clients).toContain('aria-disabled={loading}');
    expect(clients).toContain('aria-busy={loading || undefined}');
    expect(clients).toContain('if (loading) return;');
    expect(clients).toContain("pendingReloadFocusRef.current = true;");
    expect(clients).toContain('aria-label="Tải lại dữ liệu khởi tạo phía máy khách"');
    expect(clients).toContain("{loading ? 'Đang tải…' : 'Tải lại'}");
  });

  it('tải lại xong: lỗi nhận tiêu điểm, thành công trả về nút tải lại', () => {
    expect(clients).toContain('const errorRef = useRef<HTMLParagraphElement | null>(null);');
    expect(clients).toContain('ref={errorRef}');
    expect(clients).toContain('tabIndex={-1}');
    expect(clients).toContain('errorRef.current?.focus();');
    expect(clients).toContain('reloadRef.current?.focus();');
    // Tải đầu không cướp tiêu điểm: chỉ khi người dùng bấm tải lại.
    expect(clients).toContain('if (loading || !pendingReloadFocusRef.current) return;');
  });

  it('đích chạm ≥44px, viền tiêu điểm ocean, không tabIndex dương', () => {
    expect(clients).toContain('min-h-[44px] min-w-[44px] shrink-0');
    // Vòng 54 S1: khóa theo màu xám tường minh vòng 53 S4.
    expect(clients).toContain('aria-disabled:cursor-not-allowed aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466]');
    expect(clients).not.toContain('aria-disabled:opacity-70');
    expect(clients).toContain('focus-visible:outline-[#003087]');
    expect(clients).not.toMatch(/tabIndex=\{[1-9]/);
  });
});

describe('vòng 28 S4: nút đăng xuất giữ tiêu điểm, lỗi nhận tiêu điểm', () => {
  it('không tự vô hiệu bằng disabled/loading gốc, guard busyRef giữ nguyên', () => {
    expect(logout).not.toContain(' disabled={busy}');
    expect(logout).not.toContain(' loading={busy}');
    expect(logout).toContain('aria-disabled={busy}');
    expect(logout).toContain('aria-busy={busy || undefined}');
    expect(logout).toContain('if (busyRef.current) return;');
    expect(logout).toContain("{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}");
    expect(logout).toContain('Đăng xuất thất bại, vui lòng thử lại');
  });

  it('lỗi đăng xuất nhận tiêu điểm thay vì để tiêu điểm rơi về đầu trang', () => {
    expect(logout).toContain('const errorRef = useRef<HTMLSpanElement | null>(null);');
    expect(logout).toContain('ref={errorRef}');
    expect(logout).toContain('tabIndex={-1}');
    expect(logout).toContain('errorRef.current?.focus();');
    expect(logout).toContain('role="alert"');
    expect(logout).not.toMatch(/tabIndex=\{[1-9]/);
  });

  it('đích chạm ≥44px qua AppButton và lớp aria-disabled rõ trạng thái', () => {
    expect(appButton).toContain('min-h-[44px]');
    expect(logout).toContain('min-w-[44px]');
    expect(logout).toContain('aria-disabled:cursor-not-allowed aria-disabled:border-[#d0d7de] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#425466]');
    expect(logout).not.toContain('aria-disabled:opacity-70');
  });
});

describe('vòng 28 S4: đăng nhập giữ tiêu điểm, lỗi gắn đúng trường', () => {
  it('nút gửi không tự vô hiệu bằng loading gốc, khóa gửi lặp giữ nguyên', () => {
    expect(login).not.toContain(' loading={loading}');
    expect(login).toContain('aria-disabled={loading}');
    expect(login).toContain('aria-busy={loading || undefined}');
    expect(login).toContain("{loading ? 'Đang đăng nhập…' : 'Đăng nhập'}");
    expect(login).toContain('if (submittingRef.current) return;');
    expect(login).toContain('body: JSON.stringify({ username, password }),');
  });

  it('đang gửi thì chặn ngay, không để kiểm trống ghi đè lỗi/tiêu điểm giữa chừng', () => {
    const guard = login.indexOf('if (submittingRef.current) return;');
    const emptyCheck = login.indexOf('if (!username.trim())');
    expect(guard).toBeGreaterThan(-1);
    expect(emptyCheck).toBeGreaterThan(guard);
  });

  it('lỗi máy chủ/mạng nhận tiêu điểm; mô tả lỗi chỉ gắn trường đang invalid', () => {
    expect(login).toContain('const errorRef = useRef<HTMLDivElement | null>(null);');
    expect(login).toContain('pendingErrorFocusRef');
    expect(login).toContain('errorRef.current?.focus();');
    expect(login).toContain('id="loi-dang-nhap"');
    expect(login).toContain(
      "aria-describedby={invalidField === 'username' ? 'goi-y-ten-dang-nhap loi-dang-nhap' : 'goi-y-ten-dang-nhap'}",
    );
    expect(login).toContain(
      "aria-describedby={invalidField === 'password' ? 'goi-y-mat-khau loi-dang-nhap' : 'goi-y-mat-khau'}",
    );
    expect(login).not.toContain("aria-describedby={error ?");
    expect(login).not.toMatch(/tabIndex=\{[1-9]/);
  });

  it('trường trống vẫn về đúng trường, nút hiện/ẩn mật khẩu ≥44px có nhãn', () => {
    expect(login).toContain("setInvalidField('username'); setError('Vui lòng nhập tên đăng nhập'); usernameRef.current?.focus();");
    expect(login).toContain("setInvalidField('password'); setError('Vui lòng nhập mật khẩu'); passwordRef.current?.focus();");
    expect(login).toContain("aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    expect(login).toContain('min-h-[44px] min-w-[44px]');
    expect(login).toContain('min-h-[48px]');
  });
});

describe('vòng 28 S4: tương phản AA và tiếng Việt có dấu', () => {
  it('chữ trắng trên gradient ocean và chữ lỗi đỏ đạt AA, viền tiêu điểm ≥3:1', () => {
    // Gradient nút chính #0a5c8c -> #0a4d73, chữ trắng.
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#0a4d73')).toBeGreaterThanOrEqual(4.5);
    // Lỗi red-800 #991b1b trên red-50 #fef2f2.
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    // Viền tiêu điểm ocean primary trên trắng.
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('không ký tự CJK trong phạm vi sửa, nhãn mới có dấu đầy đủ', () => {
    for (const [name, content] of Object.entries({ clients, logout, login })) {
      expect(content, name).not.toMatch(/[㐀-鿿豈-﫿]/);
    }
    expect(login).toContain('Đang đăng nhập…');
    expect(logout).toContain('Đang đăng xuất…');
    expect(clients).toContain('Đang tải…');
  });
});
