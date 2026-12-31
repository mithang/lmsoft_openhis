import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 96 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * thanh trên xanh đậm #003087, menu ngang không sidebar,
 * trắng trong nghiêm túc, một xanh duy nhất, nội dung full
 * màn hình không gom giữa, không gradient/nhiều màu, đích
 * chạm >=44px, tiếng Việt có dấu đầy đủ. Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền 82a4ba286, src/app ngoài api):
 * bảng màu một xanh #003087 (đỏ chỉ lỗi/khóa), không
 * gradient, không chữ dưới 14px, không max-w gom giữa,
 * đích chạm >=44px, tiêu đề h1 một họ chữ tối (vòng 95),
 * loading.tsx (vòng 94) và global-error.tsx (vòng 93) đã
 * có. Khuyết thật còn sót ở trạng thái tương tác của trang
 * lỗi toàn cục: global-error.tsx trình bày toàn bộ bằng
 * style nội tuyến nên hai hành động duy nhất của cổng khi
 * root layout hỏng — nút Thử lại và liên kết Về trang tổng
 * quan — không có hover và không có vòng tiêu điểm
 * focus-visible tường minh, trong khi error.tsx/not-found
 * cùng họ đều có hover:bg-[#00215C]/hover:bg-[#F0F4F5] và
 * focus-visible outline 2px #003087; tiêu đề h1 còn bị
 * outline:'none' nội tuyến mà không có viền thay thế khi
 * nhận tiêu điểm chương trình (error.tsx có focus ring).
 * Người dùng chuột không thấy phản hồi rê chuột, người
 * dùng bàn phím chỉ còn viền mặc định của trình duyệt —
 * lệch chuẩn mẫu 3 và lệch chính trang lỗi anh em.
 * Senior tự duyệt: thêm khối <style> tự chứa trong <head>
 * của global-error (vẫn không dựa globals.css/Tailwind,
 * không className) khai hover/focus-visible đúng họ
 * error.tsx — nút chính hover #00215C, liên kết hover
 * #F0F4F5, focus-visible outline 2px #003087 lệch 2px,
 * tiêu đề nhận tiêu điểm có viền cùng xanh, forced-colors
 * dùng Highlight. Quy tắc hover cần !important vì nền nút/
 * liên kết đang khai nội tuyến (style nội tuyến thắng
 * stylesheet thường). Bỏ outline:'none' ở h1 để viền tiêu
 * điểm hiện được. Không đổi nghiệp vụ/API/route/data-testid/
 * aria, chữ tiếng Việt có dấu và đích chạm 48px giữ nguyên.
 * Khóa cũ vòng 93 (tập hex đúng 6 màu) cập nhật thêm hai
 * màu hover #00215C/#F0F4F5 vốn đã là màu hover chuẩn của
 * error.tsx trong cùng cổng — ghi rõ là stale lock. Chưa
 * kiểm trình duyệt trong slice — web-checker xác nhận sau
 * hợp nhất (kích hoạt lỗi root layout thật sẽ phá phiên
 * kiểm tra nên chỉ kiểm tĩnh tại đây).
 */
const appDir = join(process.cwd(), 'src/app');
const src = readFileSync(join(appDir, 'global-error.tsx'), 'utf8');
const errorSrc = readFileSync(join(appDir, 'error.tsx'), 'utf8');

describe('vòng 96 S2 — hover/focus trang lỗi toàn cục đúng họ error.tsx mẫu 3', () => {
  it('trang lỗi anh em có hover/focus-visible làm chuẩn đối chiếu', () => {
    expect(errorSrc).toContain('hover:bg-[#00215C]');
    expect(errorSrc).toContain('hover:bg-[#F0F4F5]');
    expect(errorSrc).toContain('focus-visible:outline-[#003087]');
  });

  it('global-error tự chứa khối style trong head, không className/globals/Tailwind', () => {
    expect(src).toContain('<style>{GLOBAL_ERROR_CSS}</style>');
    expect(src.indexOf('<style>{GLOBAL_ERROR_CSS}</style>')).toBeGreaterThan(
      src.indexOf('<head>'),
    );
    expect(src.indexOf('<style>{GLOBAL_ERROR_CSS}</style>')).toBeLessThan(
      src.indexOf('</head>'),
    );
    expect(src).not.toContain('className=');
    expect(src).not.toContain('globals.css');
    expect(src).not.toMatch(/gradient/i);
  });

  it('nút chính hover xanh đậm hơn, liên kết hover xám nhạt, đúng màu error.tsx', () => {
    expect(src).toMatch(/button:hover\{background:#00215C!important\}/);
    expect(src).toMatch(/a:hover\{background:#F0F4F5!important\}/);
  });

  it('focus-visible outline 2px một xanh #003087, forced-colors dùng Highlight', () => {
    expect(src).toContain(
      'button:focus-visible,a:focus-visible{outline:2px solid #003087;outline-offset:2px}',
    );
    expect(src).toContain('@media (forced-colors:active)');
    expect(src).toContain('outline-color:Highlight');
  });

  it('tiêu đề nhận tiêu điểm có viền thay thế, không còn outline none nội tuyến', () => {
    expect(src).toContain('h1:focus{outline:2px solid #003087;outline-offset:2px}');
    expect(src).not.toContain("outline: 'none'");
    expect(src).toContain('tabIndex={-1}');
    expect(src).toContain('headingRef.current?.focus()');
  });

  it('giữ nguyên hành động, đích chạm 48px và chữ tiếng Việt có dấu', () => {
    expect(src.match(/minHeight: 48/g)).toHaveLength(2);
    expect(src).toContain('onClick={reset}');
    expect(src).toContain('href="/"');
    expect(src).toContain('Thử lại');
    expect(src).toContain('Về trang tổng quan');
    expect(src).toContain('Đã xảy ra lỗi');
    // Một xanh duy nhất: hex chỉ gồm xanh mẫu 3, xanh hover
    // của error.tsx và thang xám/chữ tối hiện hành.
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
});
