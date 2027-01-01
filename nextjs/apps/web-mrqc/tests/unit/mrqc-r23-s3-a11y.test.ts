import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 23 — S3 tiếp cận (a11y), mục Gán vai trò trong chi
 * tiết người dùng (UserDetailClient, vòng 18 S2). Nền 59a219c5a.
 *
 * Mục này ra đời sau các đợt quét a11y vòng 2–17 và chưa qua
 * vòng a11y nào (vòng 20–22 S3 xử lý tổng quan/toàn văn/chọn
 * người dùng), nên còn đúng các lớp khuyết đã sửa khắp portal:
 *
 * 1) disabled gốc ở mọi điều khiển: nút "Cập nhật vai trò" khi
 *    chưa đổi gì rời thứ tự Tab, không khám phá được và không
 *    có lý do; bấm "Xác nhận cập nhật" thì chính nút đang focus
 *    thành disabled, focus rơi về body; checkbox vai trò khi
 *    đang xác nhận/lưu không tới được bằng Tab nên trạng thái
 *    đã chọn không kiểm chứng được trước khi ghi.
 * 2) Chuyển bước tháo nút đang focus khỏi DOM mà không trả
 *    focus: "Cập nhật vai trò" → khối xác nhận (tóm tắt thêm/gỡ
 *    không được focus/thông báo), "Hủy" → nút cập nhật, lưu
 *    xong/lỗi → tiêu đề mục (thông báo kết quả ở đó), "Thử lại"
 *    tải danh sách → trạng thái đang tải.
 * 3) Tên truy cập trần "Thử lại"/"Hủy"/"Cập nhật vai trò"/
 *    "Xác nhận cập nhật" không nêu tài khoản đích; giá trị hồ
 *    sơ trống hiện "—" trần cho trình đọc (ManageBrowse/toàn
 *    văn đã sửa sr-only "Không có dữ liệu", chi tiết chưa).
 *
 * Sửa: aria-disabled + aria-busy + chặn handler thay disabled
 * gốc (checkbox chặn click/change và khôi phục trạng thái),
 * gợi ý lý do nút cập nhật chưa dùng được qua aria-describedby;
 * mở xác nhận focus tiêu đề xác nhận (h3), hủy trả focus về nút
 * cập nhật, lưu xong/lỗi và thử lại trả focus về tiêu đề mục
 * Gán vai trò; aria-label chứa nguyên văn nhãn nhìn thấy + tài
 * khoản (Label in Name); "—" kèm sr-only. Giữ nguyên nghiệp
 * vụ/payload/testid/nhãn nhìn thấy, mẫu 3 một xanh #003087,
 * tiếng Việt có dấu, đích chạm 44px không đổi. Không đụng
 * HO71/globals.css/src/lib/docs.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/tên truy cập/focus, không chứng minh trải nghiệm
 * đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const detail = read('src/app/nguoi-dung/[account]/UserDetailClient.tsx');

describe('MRQC r23 S3 a11y — gán vai trò: không disabled gốc, giữ focus', () => {
  it('không còn disabled gốc hay lớp disabled: trong chi tiết người dùng', () => {
    expect(detail).not.toContain(' disabled={');
    expect(detail).not.toContain(' disabled:');
  });

  it('nút Cập nhật vai trò aria-disabled + lý do qua aria-describedby, chặn handler', () => {
    expect(detail).toContain('aria-disabled={!dirty || saving || undefined}');
    expect(detail).toContain('aria-describedby="role-assign-hint"');
    expect(detail).toContain('id="role-assign-hint"');
    expect(detail).toContain('Chưa có thay đổi nào');
    expect(detail).toContain('if (!dirty || saving) return;');
    expect(detail).toContain('data-testid="role-assign-save"');
  });

  it('checkbox vai trò vẫn tới được bằng Tab khi khóa, đổi trạng thái bị chặn và khôi phục', () => {
    expect(detail).toContain('aria-disabled={saving || confirming || undefined}');
    expect(detail).toContain('if (saving || confirming) {');
    expect(detail).toContain('e.preventDefault();');
    expect(detail).toContain('e.currentTarget.checked = checked.has(o.id);');
    expect(detail).toContain('data-testid={`role-assign-check-${o.id}`}');
  });

  it('Xác nhận/Hủy aria-disabled khi đang lưu, handler tự chặn', () => {
    expect(detail).toContain('aria-disabled={saving || undefined}');
    expect(detail).toContain('aria-busy={saving || undefined}');
    expect(detail).toContain('if (saving) return;');
    expect(detail).toContain('data-testid="role-assign-confirm-save"');
  });
});

describe('MRQC r23 S3 a11y — gán vai trò: focus theo bước xác nhận', () => {
  it('mở xác nhận focus tiêu đề xác nhận h3, không rơi về body', () => {
    expect(detail).toContain('const confirmHeadingRef = useRef<HTMLHeadingElement>(null);');
    expect(detail).toContain('confirmHeadingRef.current?.focus()');
    expect(detail).toContain('<h3 ref={confirmHeadingRef} tabIndex={-1}');
    expect(detail).toContain('Xác nhận cập nhật vai trò?');
  });

  it('hủy trả focus về nút Cập nhật vai trò', () => {
    expect(detail).toContain("pendingFocusRef.current = 'update';");
    expect(detail).toContain('ref={updateButtonRef}');
    expect(detail).toContain('updateButtonRef.current?.focus()');
  });

  it('lưu xong/lỗi và thử lại trả focus về tiêu đề mục Gán vai trò', () => {
    expect(detail).toContain("pendingFocusRef.current = 'heading';");
    expect(detail).toContain('ref={headingRef}');
    expect(detail).toContain('headingRef.current?.focus()');
    expect(detail).toContain('<h2 ref={headingRef} id="role-assign-heading" tabIndex={-1}');
  });

  it('không cướp focus khi mới tải trang (chỉ focus khi có ý định chờ)', () => {
    expect(detail).toContain('const pendingFocusRef = useRef<');
    expect(detail).toContain('if (!pending) return;');
  });
});

describe('MRQC r23 S3 a11y — gán vai trò: tên truy cập nêu tài khoản, hồ sơ trống đọc rõ', () => {
  it('aria-label chứa nguyên văn nhãn nhìn thấy + tài khoản đích', () => {
    expect(detail).toContain(
      'aria-label={`Cập nhật vai trò cho tài khoản ${account}`}',
    );
    expect(detail).toContain(
      "`Xác nhận cập nhật vai trò cho tài khoản ${account}`",
    );
    expect(detail).toContain(
      "`Đang cập nhật… vai trò cho tài khoản ${account}`",
    );
    expect(detail).toContain(
      'aria-label={`Hủy cập nhật vai trò cho tài khoản ${account}`}',
    );
    expect(detail).toContain(
      'aria-label={`Thử lại tải danh sách vai trò cho tài khoản ${account}`}',
    );
    // Nhãn nhìn thấy giữ nguyên cho mắt (Label in Name).
    expect(detail).toContain('Cập nhật vai trò\n              </button>');
    expect(detail).toContain("{saving ? 'Đang cập nhật…' : 'Xác nhận cập nhật'}");
  });

  it('tiêu đề mục kèm tài khoản cho điều hướng theo tiêu đề', () => {
    expect(detail).toContain(
      'Gán vai trò<span className="sr-only"> cho tài khoản {account}</span>',
    );
  });

  it('giá trị hồ sơ trống: gạch cho mắt, "Không có dữ liệu" cho trình đọc', () => {
    expect(detail).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(detail).toContain("value === '—'");
  });

  it('regression: đích chạm 44px + focus-visible mẫu 3 giữ nguyên', () => {
    expect(detail).toContain('min-h-[44px]');
    expect(detail).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
    expect(detail).toContain('accent-[#003087]');
  });
});
