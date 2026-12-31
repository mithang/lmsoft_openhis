import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 93 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * top bar #003087, menu ngang không sidebar, trắng nghiêm túc
 * một xanh, content full màn hình, chữ >=14px, đích chạm
 * >=44px, tiếng Việt có dấu. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét nền 38f3c0799, src/app): bảng màu/
 * gradient/chữ nhỏ/max-w/focus ring/tiêu đề từng trang đã sạch
 * qua các vòng trước. Khuyết thật còn sót ở trang lỗi toàn cục:
 * src/app có error.tsx (lỗi trong trang, còn layout) và
 * not-found.tsx nhưng không có global-error.tsx, nên lỗi ngay
 * ở root layout (layout.tsx/globals.css hỏng) rơi về trang lỗi
 * mặc định của Next.js — tiếng Anh, không thanh trên #003087,
 * không nhận diện Viet HIS — Base Web, chữ và đích chạm ngoài
 * chuẩn mẫu 3. Portal mẫu web-base-hosp đã có global-error tự
 * chứa từ lâu; web-base-web chưa có.
 * Senior tự duyệt: thêm src/app/global-error.tsx tự chứa đúng
 * quy ước Next.js (tự khai html lang="vi"/body, không dựa
 * globals.css/Tailwind vì chính chúng có thể đã hỏng nên dùng
 * style nội tuyến), trình bày đồng bộ error.tsx hiện hành:
 * thanh trên #003087 full chiều ngang với huy hiệu VH trắng,
 * thẻ trắng viền xám vạch đỉnh một xanh, chữ tối >=14px, hai
 * hành động Thử lại/Về trang tổng quan cao 48px, mã lỗi digest
 * xuống dòng được. Chỉ hiện digest, không hiện message/stack
 * (chi tiết ở nhật ký máy chủ); tiêu đề nhận tiêu điểm như
 * error.tsx. Không đổi nghiệp vụ/API/route/data-testid của
 * trang nào; tệp mới chỉ hiện khi root layout lỗi. Chưa kiểm
 * trình duyệt trong slice — web-checker xác nhận sau hợp nhất
 * (kích hoạt lỗi layout thật trên bản chạy sẽ phá phiên kiểm
 * tra nên chỉ kiểm tĩnh + biên dịch tại đây).
 */
const globalErrorPath = join(process.cwd(), 'src/app/global-error.tsx');
const src = existsSync(globalErrorPath) ? readFileSync(globalErrorPath, 'utf8') : '';

describe('vòng 93 S2 — trang lỗi toàn cục mẫu 3 tự chứa, tiếng Việt có dấu', () => {
  it('có global-error.tsx tự khai html/body, không dựa globals.css/Tailwind', () => {
    expect(existsSync(globalErrorPath)).toBe(true);
    expect(src.startsWith("'use client';")).toBe(true);
    expect(src).toContain('<html lang="vi">');
    expect(src).toContain('<body');
    expect(src).not.toContain('globals.css');
    expect(src).not.toContain('className=');
    expect(src).toContain('<title>Đã xảy ra lỗi | Base Web</title>');
    expect(src).toContain('name="viewport"');
  });

  it('thanh trên một xanh #003087 full ngang, thẻ trắng vạch đỉnh cùng xanh, không gradient/bóng', () => {
    expect(src).toContain("background: '#003087'");
    expect(src).toContain("borderTop: '4px solid #003087'");
    expect(src).toContain("background: '#ffffff'");
    expect(src).not.toMatch(/gradient/i);
    expect(src).not.toContain('boxShadow');
    // Một xanh duy nhất: không màu nhấn thứ hai ngoài xám/chữ tối.
    // Vòng 96 S2 (stale lock): thêm hai màu hover #00215C/
    // #F0F4F5 vốn là màu hover chuẩn của error.tsx cùng cổng
    // khi global-error bổ sung hover/focus-visible.
    const hexes = new Set(
      [...src.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase()),
    );
    expect([...hexes].sort()).toEqual(
      [
        '#00215C',
        '#003087',
        '#1F2A33',
        '#42525E',
        '#768692',
        '#D0D7DE',
        '#F0F4F5',
        '#FFFFFF',
      ].sort(),
    );
  });

  it('chữ hiển thị >=14px, hai hành động cao 48px, nội dung tiếng Việt có dấu', () => {
    const fontSizes = [...src.matchAll(/fontSize: (\d+)/g)].map((m) => Number(m[1]));
    expect(fontSizes.length).toBeGreaterThan(0);
    expect(Math.min(...fontSizes)).toBeGreaterThanOrEqual(14);
    expect(src.match(/minHeight: 48/g)).toHaveLength(2);
    expect(src).toContain('Viet HIS — Base Web');
    expect(src).toContain('Hệ thống thông tin bệnh viện');
    expect(src).toContain('Đã xảy ra lỗi');
    expect(src).toContain('Thử lại');
    expect(src).toContain('Về trang tổng quan');
    expect(src).toContain('Mã lỗi:');
  });

  it('chỉ hiện digest, tiêu đề nhận tiêu điểm, nút thử lại gọi reset', () => {
    expect(src).toContain('error?.digest');
    expect(src).not.toContain('error.message');
    expect(src).not.toContain('error.stack');
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain('headingRef.current?.focus()');
    expect(src).toContain('onClick={reset}');
    expect(src).toContain('href="/"');
  });
});
