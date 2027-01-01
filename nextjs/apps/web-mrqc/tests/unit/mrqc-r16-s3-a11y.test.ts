import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 16 — S3 tiếp cận (a11y), chỉ src/app/nguoi-dung +
 * test này (nền V2.2 62137a60e). Cụm khuyết thật còn sót sau
 * vòng 10–15: phân trang danh sách người dùng là nơi DUY NHẤT
 * trong components/** + src/app/** còn dùng thuộc tính
 * `disabled` thật trên nút (UsersClient "Trang trước"/"Trang
 * sau"), trong khi phân trang ManageBrowse (vòng 10) và
 * SsoAdminGrids đã chuyển sang aria-disabled + chặn onClick.
 * Hệ quả: người dùng bàn phím bấm "Trang sau" tới trang cuối
 * (hoặc bấm khi đang tải lại) thì nút đang focus bị disabled
 * ngay, focus rơi về body, mất vị trí; nút disabled cũng không
 * tới được bằng Tab nên trình đọc màn hình không nghe được
 * trạng thái khóa của nó. Sửa theo đúng mẫu anh em: aria-disabled
 * giữ focus + vẫn nghe được, onClick tự chặn khi khóa/đang tải,
 * lớp mờ/con trỏ theo aria-disabled thay disabled:.
 * Giữ nguyên nghiệp vụ/payload/testid/aria-label, mẫu 3 một
 * xanh #003087, tiếng Việt có dấu, đích chạm 44px không đổi.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/focus, không chứng minh trải nghiệm đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const users = read('src/app/nguoi-dung/UsersClient.tsx');
const ssoGrids = read('src/components/SsoAdminGrids.tsx');

describe('MRQC r16 S3 a11y — phân trang người dùng: aria-disabled giữ focus', () => {
  it('tiền đề: mẫu anh em SsoAdminGrids đã dùng aria-disabled cho phân trang', () => {
    expect(ssoGrids).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(ssoGrids).not.toContain(' disabled={loading || page');
  });

  it('không còn disabled thật trên hai nút phân trang người dùng', () => {
    expect(users).not.toContain('disabled={loading || page <= 1}');
    expect(users).not.toContain('disabled={loading || page >= totalPages}');
    expect(users).not.toContain(' disabled={');
    // Dấu cách đầu: lớp mới aria-disabled:opacity-40 chứa chuỗi con này.
    expect(users).not.toContain(' disabled:opacity-40');
  });

  it('aria-disabled nói đúng trạng thái khóa: đang tải hoặc tới trang biên', () => {
    expect(users).toContain('aria-disabled={loading || page <= 1 || undefined}');
    expect(users).toContain('aria-disabled={loading || page >= totalPages || undefined}');
  });

  it('onClick tự chặn khi khóa nên aria-disabled không cho qua trang biên/đang tải', () => {
    expect(users).toContain('onClick={() => { if (!loading && page > 1) setPage(page - 1); }}');
    expect(users).toContain(
      'onClick={() => { if (!loading && page < totalPages) setPage(page + 1); }}',
    );
    expect(users).not.toContain('onClick={() => setPage(page - 1)}');
    expect(users).not.toContain('onClick={() => setPage(page + 1)}');
  });

  it('lớp mờ/con trỏ khóa theo aria-disabled, đích chạm 44px và tên nút giữ nguyên', () => {
    expect(users).toContain('aria-disabled:cursor-not-allowed aria-disabled:opacity-40');
    expect(users).toContain('data-testid="nguoi-dung-prev"');
    expect(users).toContain('data-testid="nguoi-dung-next"');
    expect(users).toContain(
      "aria-label={page > 1 ? `Trang trước danh sách người dùng, tới trang ${page - 1}` : 'Trang trước danh sách người dùng'}",
    );
    expect(users).toContain(
      "aria-label={page < totalPages ? `Trang sau danh sách người dùng, tới trang ${page + 1}` : 'Trang sau danh sách người dùng'}",
    );
    expect(users).toContain('aria-label="Phân trang danh sách người dùng"');
  });
});
