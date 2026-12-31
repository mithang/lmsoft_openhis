import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 94 S2 web-base-web — UI mẫu 3 chỉ trong src/app:
 * thanh trên #003087, menu ngang không sidebar, trắng nghiêm
 * túc một xanh, nội dung full màn hình, chữ >=14px, đích chạm
 * >=44px, tiếng Việt có dấu. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét nền af8878aa0, src/app): bảng màu một
 * xanh #003087 (đỏ chỉ trạng thái lỗi/khóa), không gradient,
 * không chữ dưới 14px, không max-w gom giữa, không bóng/bo
 * lớn — đã sạch qua các vòng trước. Khuyết thật còn sót ở
 * trạng thái chờ chuyển trang: cổng có 38 trang page.tsx, 36
 * trang máy chủ force-dynamic chờ requireOperator/API, nhưng
 * không có loading.tsx nào trong src/app, nên khi bấm menu
 * chuyển màn người dùng chỉ thấy màn hình cũ đứng yên (lần đầu
 * vào cổng là trang trắng) mà không biết hệ thống đang tải
 * hay đã treo; trình đọc màn hình cũng không được thông báo.
 * Portal mẫu web-base-hosp đã có loading.tsx khung xương mẫu 3
 * từ đợt demo-ready; web-base-web chưa có.
 * Senior tự duyệt: thêm src/app/loading.tsx theo quy ước
 * Next.js (tự động bọc Suspense cho mọi trang con), khung
 * xương đúng hình Shell mẫu 3 để không nhảy bố cục: thanh
 * trên #003087 full ngang với huy hiệu VH trắng và tên cổng,
 * dải menu ngang trắng cao 44px, nội dung full màn hình trắng
 * với thanh tiến trình một xanh và khung bảng xám nhạt. Chữ
 * hiển thị tiếng Việt có dấu >=14px, role="status" +
 * aria-live để trình đọc màn hình thông báo đang tải, khung
 * xương trang trí aria-hidden, tôn trọng giảm chuyển động
 * (tắt nhịp mờ/trượt, thanh tiến trình đứng yên full chiều
 * ngang). Không nút/liên kết/ô nhập giả, không dữ liệu, không
 * đổi nghiệp vụ/API/route/data-testid của trang nào. Chưa
 * kiểm trình duyệt trong slice — web-checker xác nhận sau hợp
 * nhất (trạng thái chờ chỉ hiện thoáng qua khi API chậm).
 */
const loadingPath = join(process.cwd(), 'src/app/loading.tsx');
const src = existsSync(loadingPath) ? readFileSync(loadingPath, 'utf8') : '';

describe('vòng 94 S2 — trạng thái chờ chuyển trang mẫu 3, tiếng Việt có dấu', () => {
  it('có loading.tsx ở gốc src/app để Next.js bọc Suspense cho mọi trang', () => {
    expect(existsSync(loadingPath)).toBe(true);
    expect(src).toContain('export default function Loading()');
    // Không điều khiển giả trong lúc chờ: không nút, liên kết, ô nhập.
    expect(src).not.toMatch(/<button|<a[\s>]|<Link|<input|<select|<textarea/);
  });

  it('thanh trên một xanh #003087 full ngang, menu ngang trắng, nội dung full màn hình', () => {
    expect(src).toContain('bg-[#003087]');
    expect(src).toContain('Viet HIS — Base Web');
    expect(src).toContain('Quản trị dữ liệu cơ sở');
    expect(src).toContain('min-h-[44px]');
    expect(src).toContain('w-full');
    expect(src).toContain('max-w-none');
    expect(src).not.toMatch(/gradient/i);
    expect(src).not.toMatch(/shadow-(md|lg|xl|2xl)|rounded-(xl|2xl|3xl)/);
    expect(src).not.toMatch(/max-w-(sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    // Một xanh duy nhất: không màu nhấn thứ hai ngoài xám/chữ tối.
    const hexes = new Set(
      [...src.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0].toUpperCase()),
    );
    for (const hex of hexes) {
      expect([
        '#003087',
        '#1F2A33',
        '#212B32',
        '#42525E',
        '#5A6B76',
        '#768692',
        '#D0D7DE',
        '#E5E9EC',
        '#F0F4F5',
        '#FFFFFF',
      ]).toContain(hex);
    }
  });

  it('chữ hiển thị >=14px tiếng Việt có dấu, thông báo cho trình đọc màn hình', () => {
    expect(src).not.toMatch(/text-xs|text-\[(9|10|11|12|13)px\]/);
    expect(src).toContain('Đang tải trang…');
    expect(src).toContain('role="status"');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('aria-busy="true"');
    // Khung xương chỉ trang trí, ẩn khỏi cây tiếp cận.
    expect(src).toContain('aria-hidden="true"');
  });

  it('chuyển động chờ tôn trọng giảm chuyển động, không shimmer/gradient', () => {
    expect(src).toContain('@media (prefers-reduced-motion:reduce)');
    expect(src).toContain('animation:none');
    expect(src).not.toMatch(/shimmer/i);
  });
});
