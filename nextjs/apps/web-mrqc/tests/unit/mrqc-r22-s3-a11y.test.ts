import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 22 — S3 tiếp cận (a11y), màn chọn người dùng
 * (UserSelectorClient, vòng 18 S1 mục 32). Nền 5c118b244.
 *
 * Màn này ra đời sau các đợt quét a11y vòng 2–17 nên còn sót
 * đúng các lớp khuyết đã sửa ở mọi bề mặt khác:
 *
 * 1) Mọi nút "Bỏ chọn" trong danh sách đã chọn có cùng tên truy
 *    cập trần — điều hướng theo nút/trình đọc không phân biệt
 *    được bỏ chọn người nào (lớp khuyết tên theo dòng đã sửa
 *    khắp portal).
 * 2) Bấm "Bỏ chọn" tháo chính nút đang focus khỏi DOM: focus
 *    rơi về body, người dùng bàn phím phải rà lại từ đầu trang;
 *    bỏ người cuối cùng còn tháo cả mục "Người dùng đã chọn".
 * 3) Nút "Xác nhận lựa chọn" dùng disabled gốc khi đang tải:
 *    rời thứ tự Tab, không khám phá được, focus đang ở nút thì
 *    rơi về body (mẫu aria-disabled + chặn handler vòng 12–17).
 * 4) Sao chép kết quả thất bại im lặng (catch chỉ tắt cờ
 *    copied); thông báo "Đã sao chép." là vùng sống chèn kèm
 *    nội dung nên trình đọc có thể không thông báo.
 *
 * Sửa: aria-label "Bỏ chọn" chứa
 * nguyên văn nhãn nhìn thấy + tên/mã người (Label in Name);
 * bỏ chọn trả focus về tiêu đề danh sách đã chọn (còn người)
 * hoặc nút Xác nhận (hết người); Xác nhận aria-disabled +
 * aria-busy + chặn handler + aria-describedby dòng đếm trạng
 * thái; lỗi sao chép role="alert" hướng dẫn sao chép thủ công,
 * vùng sống "Đã sao chép." luôn hiện diện trong khối kết quả.
 * Checkbox đồng bộ accent xanh mẫu 3 #003087 như chi tiết
 * người dùng. Giữ nguyên nghiệp vụ/payload/testid/nhãn nhìn
 * thấy, mẫu 3 một xanh, tiếng Việt có dấu. Đích chạm
 * 32/36/40px đã được globals.css vòng 21 S5 nâng 44px ở khổ
 * hẹp/máy chỉ chạm nên không đổi kích thước gốc ở đây. Không đụng
 * HO71/globals.css/src/lib.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca)
 * BLOCKED — không có trong VM; test chỉ khóa cấu trúc
 * ARIA/tên truy cập/focus, không chứng minh trải nghiệm
 * đọc màn hình.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');

describe('MRQC r22 S3 a11y — chọn người dùng: checkbox mẫu 3', () => {
  it('checkbox đồng bộ accent xanh mẫu 3, không co khi tên dài', () => {
    expect(selector).toContain('h-5 w-5 shrink-0 accent-[#003087]');
    expect(selector).not.toContain('className="h-5 w-5"');
  });
});

describe('MRQC r22 S3 a11y — chọn người dùng: tên nút theo người, không mất focus', () => {
  it('nút Bỏ chọn nêu tên/mã người, chứa nguyên văn nhãn nhìn thấy', () => {
    expect(selector).toContain(
      "aria-label={`Bỏ chọn ${n.text || 'Chưa có tên'}${n.code ? ` (${n.code})` : ''}`}",
    );
    expect(selector).toContain('Bỏ chọn\n                </button>');
  });

  it('bỏ chọn trả focus về tiêu đề danh sách hoặc nút Xác nhận, không rơi về body', () => {
    expect(selector).toContain('const removeSelected = (node: SelectorNode) => {');
    expect(selector).toContain('selectedHeadingRef.current?.focus()');
    expect(selector).toContain('acceptButtonRef.current?.focus()');
    expect(selector).toContain('ref={selectedHeadingRef}');
    expect(selector).toContain('tabIndex={-1}');
    expect(selector).toContain('ref={acceptButtonRef}');
    // Checkbox trong cây vẫn dùng toggle thường, không cướp focus.
    expect(selector).toContain('onToggle={toggle}');
  });
});

describe('MRQC r22 S3 a11y — chọn người dùng: Xác nhận giữ focus, sao chép có phản hồi', () => {
  it('Xác nhận aria-disabled/aria-busy + chặn handler thay disabled gốc', () => {
    expect(selector).toContain('aria-disabled={loading || undefined}');
    expect(selector).toContain('aria-busy={loading || undefined}');
    expect(selector).toContain('aria-describedby="user-selector-count"');
    expect(selector).toContain('id="user-selector-count"');
    expect(selector).not.toContain('disabled={loading}');
    expect(selector).not.toContain('disabled:opacity-60');
    expect(selector).toContain('if (loading) return;');
  });

  it('sao chép thất bại báo role="alert", thành công qua vùng sống luôn hiện diện', () => {
    expect(selector).toContain('setCopyError(true)');
    expect(selector).toContain('role="alert"');
    expect(selector).toContain('Không sao chép được tự động');
    // Vùng sống render sẵn (rỗng) trong khối kết quả, nội dung
    // đổi sau khi sao chép mới được thông báo.
    expect(selector).toContain('<span className="text-sm text-slate-700" aria-live="polite">');
    expect(selector).toContain("{copied ? 'Đã sao chép.' : ''}");
    expect(selector).not.toContain('{copied ? (\n              <span');
  });
});
