import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 10 — S3 tiếp cận (a11y), chỉ src/components (trừ Shell.tsx),
 * không globals.css/lib/app/docs (nền 60d77db5b). Khuyết thật còn lại:
 * 1) aria-invalid/describedby sai trường: đăng nhập và cấu hình gắn
 *    invalid cho CẢ HAI ô với mọi lỗi (trống một ô, lỗi máy chủ) —
 *    trình đọc màn hình báo sai ô. Chỉ lỗi kiểm tra tại chỗ mới gắn
 *    đúng ô đó; lỗi máy chủ/mạng không đánh dấu ô nào (role=alert
 *    đã thông báo). Bốn ô bắt buộc này cũng thiếu dấu * + sr-only.
 * 2) Tên truy cập theo dòng: Sửa/Xóa hạng mục chỉ có tên — hai hạng
 *    mục trùng tên không phân biệt được; thêm mã như hộp xác nhận xóa.
 *    Chọn cấu hình không có trạng thái chọn (aria-pressed) nên ở
 *    forced-colors không phân biệt được dòng đang sửa, và bấm chọn
 *    xong biểu mẫu dưới bảng được điền lặng lẽ.
 * 3) Mất focus: nút phân trang bị disabled ngay khi đang focus (tới
 *    trang cuối/đầu, hoặc đang tải ở lưới SSO) làm focus rơi về body;
 *    đổi sang aria-disabled + chặn onClick, giữ focus và vẫn nghe
 *    được trạng thái khóa (globals.css đã nhuộm GrayText/Highlight
 *    cho aria-disabled/aria-pressed ở forced-colors). Phê duyệt đơn
 *    xong nút bị disabled (hết đơn đã chọn), xóa/lưu hạng mục xong
 *    nút của dòng biến mất — focus phải tới thông báo kết quả.
 * 4) Đích chạm 44px cả chiều ngang cho nút hẹp theo dòng/phân trang.
 * Giữ nguyên nghiệp vụ/payload/thông báo/testid, mẫu 3 một xanh
 * #003087, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/đích chạm,
 * không chứng minh được trải nghiệm đọc màn hình thật.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const login = comp('LoginForm.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const donXin = comp('DonXinClient.tsx');
const manageBrowse = comp('ManageBrowse.tsx');
const ssoGrids = comp('SsoAdminGrids.tsx');

describe('MRQC r10 S3 a11y — aria-invalid đúng trường đăng nhập/cấu hình', () => {
  it('đăng nhập: chỉ ô trống bị invalid, lỗi máy chủ không đánh dấu ô', () => {
    expect(login).toContain("const [fieldError, setFieldError] = useState<'username' | 'password' | null>(null);");
    expect(login).toContain("if (!username.trim()) { setFieldError('username');");
    expect(login).toContain("if (!password) { setFieldError('password');");
    expect(login).toContain("aria-invalid={fieldError === 'username' ? true : undefined}");
    expect(login).toContain("aria-invalid={fieldError === 'password' ? true : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'username' ? 'mrqc-login-error' : undefined}");
    expect(login).toContain("aria-describedby={fieldError === 'password' ? 'mrqc-login-error' : undefined}");
    expect(login).not.toContain('aria-invalid={error ? true : undefined}');
    // Sửa ô nào chỉ xóa dấu lỗi của ô đó.
    expect(login).toContain("if (fieldError === 'username') { setFieldError(null); setError(null); }");
    expect(login).toContain("if (fieldError === 'password') { setFieldError(null); setError(null); }");
  });

  it('cấu hình: chỉ ô trống bị invalid, lỗi lưu máy chủ không đánh dấu ô', () => {
    expect(sysConfig).toContain("const [fieldError, setFieldError] = useState<'code' | 'value' | null>(null);");
    expect(sysConfig).toContain("if (!code.trim()) { setFieldError('code');");
    expect(sysConfig).toContain("if (!value.trim()) { setFieldError('value');");
    expect(sysConfig).toContain("aria-invalid={fieldError === 'code' ? true : undefined}");
    expect(sysConfig).toContain("aria-invalid={fieldError === 'value' ? true : undefined}");
    expect(sysConfig).toContain("aria-describedby={fieldError === 'code' ? 'mrqc-sysconfig-error' : undefined}");
    expect(sysConfig).toContain("aria-describedby={fieldError === 'value' ? 'mrqc-sysconfig-error' : undefined}");
    expect(sysConfig).not.toContain('aria-invalid={error ? true : undefined}');
  });

  it('bốn ô bắt buộc có dấu * cho mắt và chữ sr-only', () => {
    expect(login.split('<span aria-hidden="true"> *</span>').length - 1).toBe(2);
    expect(login.split('<span className="sr-only"> (bắt buộc)</span>').length - 1).toBe(2);
    expect(sysConfig.split('<span aria-hidden="true"> *</span>').length - 1).toBe(2);
    expect(sysConfig.split('<span className="sr-only"> (bắt buộc)</span>').length - 1).toBe(2);
  });
});

describe('MRQC r10 S3 a11y — tên truy cập theo dòng + trạng thái chọn cấu hình', () => {
  it('Sửa/Xóa hạng mục kèm mã để phân biệt dòng trùng tên, đích 44px hai chiều', () => {
    expect(hangMuc).toContain('aria-label={`Sửa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
    expect(hangMuc).toContain('aria-label={`Xóa hạng mục ${fmt(r.Name)}, mã ${fmt(r.Code)}`}');
    expect(hangMuc.split('min-h-[44px] min-w-[44px]').length - 1).toBeGreaterThanOrEqual(2);
  });

  it('chọn cấu hình: aria-pressed theo mã đang sửa, focus tới ô Giá trị mới', () => {
    expect(sysConfig).toContain('aria-pressed={trimmedCode(code) !== \'\' && trimmedCode(code) === trimmedCode(row.Code)}');
    expect(sysConfig).toContain('const valueRef = useRef<HTMLInputElement | null>(null);');
    expect(sysConfig).toContain('valueRef.current?.focus();');
    expect(sysConfig).toContain('ref={valueRef}');
  });
});

describe('MRQC r10 S3 a11y — focus không rơi về body', () => {
  it('phân trang ManageBrowse/SSO: aria-disabled thay disabled, onClick có chặn', () => {
    expect(manageBrowse).not.toContain(' disabled={page <= 1}');
    expect(manageBrowse).not.toContain(' disabled={page >= totalPages}');
    expect(manageBrowse).toContain('aria-disabled={page <= 1 || undefined}');
    expect(manageBrowse).toContain('aria-disabled={page >= totalPages || undefined}');
    expect(manageBrowse).toContain('onClick={() => { if (page > 1) { setPage(page - 1); setSelected(null); } }}'); // r21 S3: đổi trang đóng chi tiết mồ côi
    expect(manageBrowse).toContain('onClick={() => { if (page < totalPages) { setPage(page + 1); setSelected(null); } }}'); // r21 S3
    expect(ssoGrids).not.toContain(' disabled={loading || page');
    expect(ssoGrids).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(ssoGrids).toContain('aria-disabled={loading || page >= Math.max(1, grid.total) || undefined}');
    expect(ssoGrids).toContain('onClick={() => { if (!loading && page > 1) setPage(page - 1); }}');
    expect(ssoGrids).toContain('onClick={() => { if (!loading && page < Math.max(1, grid.total)) setPage(page + 1); }}');
    // Nút Trước/Sau hẹp: đích ngang 44px.
    expect(ssoGrids).toContain('min-h-[44px] min-w-[44px]');
  });

  it('phê duyệt đơn xong focus tới thông báo kết quả', () => {
    expect(donXin).toContain('const messageRef = useRef<HTMLParagraphElement | null>(null);');
    expect(donXin).toContain('messageRef.current?.focus();');
    expect(donXin).toContain('ref={messageRef} tabIndex={-1}');
  });

  it('lưu/xóa hạng mục xong focus tới thông báo kết quả', () => {
    expect(hangMuc).toContain('const messageRef = useRef<HTMLParagraphElement | null>(null);');
    expect(hangMuc.split('messageRef.current?.focus();').length - 1).toBe(2);
    expect(hangMuc).toContain('ref={messageRef} tabIndex={-1}');
  });
});
