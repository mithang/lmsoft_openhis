import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 99 S2 web-base-web — UI mẫu 3 trong src/app +
 * src/components trình bày: thanh trên #003087, menu ngang
 * không sidebar, trắng trong nghiêm túc, một xanh duy nhất,
 * nội dung full màn hình không gom giữa, không gradient/
 * nhiều màu, đích chạm >=44px, chữ >=14px, tiếng Việt có
 * dấu đầy đủ. Quy trình: Planning → Review → Development →
 * Testing → Review → Publishing (chỉ commit branch, không
 * merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét nền f43c78c8a, src/app +
 * src/components): bảng màu một xanh #003087 (đỏ chỉ lỗi/
 * khóa/phá hủy), không gradient, không chữ dưới 14px,
 * không max-w gom giữa, thẻ số liệu chữ tối (vòng 98) đã
 * sạch. Khuyết thật còn sót ở nút hành động chính: mọi nút
 * chính nền xanh #003087 chữ trắng đích chạm >=44px trong
 * cổng đều font-semibold (btnCls BaseCrudClient/
 * BaseDot160Tools, nút gửi đổi mật khẩu, nút trang chủ/
 * người dùng/cơ sở/ứng dụng/biểu đồ), nút phụ viền xám nền
 * trắng mới font-medium — nhưng nút xác nhận của
 * OceanConfirmDialog, hộp thoại dùng chung cho mọi thao tác
 * xóa/xác nhận toàn cổng, lại font-medium ở cả hai nhánh
 * (xanh thường và đỏ phá hủy). Cùng một hành động chính,
 * mở hộp xác nhận thì chữ nút mỏng đi một bậc so với nút
 * vừa bấm và so với nút hủy font-medium ngay cạnh — thứ
 * bậc hành động chính/phụ biến mất đúng lúc cần rõ nhất.
 * Senior tự duyệt: hai nhánh nút xác nhận về font-semibold
 * như họ nút chính toàn cổng; nút hủy giữ font-medium của
 * họ nút phụ. Giữ nguyên nhãn tiếng Việt có dấu, màu nền/
 * hover/focus, data-testid, Esc/hủy/xác nhận và mọi logic.
 * Chưa kiểm trình duyệt trong slice — web-checker xác nhận
 * sau hợp nhất.
 */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'api' ? [] : tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

const root = process.cwd();
const dialog = readFileSync(
  join(root, 'src/components/OceanConfirmDialog.tsx'),
  'utf8',
);

// Chuỗi lớp nút hành động chính: nền xanh một xanh hoặc đỏ
// phá hủy, chữ trắng, đích chạm >=44px, có khai trọng lượng.
const primaryActions = [
  ...tsxFiles(join(root, 'src/app')),
  ...tsxFiles(join(root, 'src/components')),
].flatMap((path) => {
  const src = readFileSync(path, 'utf8');
  return [...src.matchAll(/['"`]([^'"`]*)['"`]/g)]
    .map((m) => m[1])
    .filter(
      (cls) =>
        (cls.includes('bg-[#003087]') || cls.includes('bg-red-700')) &&
        cls.includes('text-white') &&
        /min-h-\[(44|48)px\]/.test(cls) &&
        /font-(medium|semibold|bold|extrabold)/.test(cls),
    )
    .map((cls) => ({ path: path.slice(root.length + 1), cls }));
});

describe('vòng 99 S2 — nút xác nhận hộp thoại một họ nút chính font-semibold mẫu 3', () => {
  it('quét đủ họ nút chính và không nút chính nào font-medium', () => {
    expect(primaryActions.length).toBeGreaterThanOrEqual(15);
    for (const a of primaryActions) {
      expect(a.cls, a.path).not.toContain('font-medium');
    }
  });

  it('cả hai nhánh xác nhận (xanh và đỏ phá hủy) font-semibold', () => {
    expect(dialog).toContain(
      'rounded-sm bg-red-700 sm:w-auto px-4 py-2 text-sm font-semibold text-white',
    );
    expect(dialog).toContain(
      'rounded-sm bg-[#003087] sm:w-auto px-4 py-2 text-sm font-semibold text-white',
    );
    expect(dialog).not.toContain('text-sm font-medium text-white');
  });

  it('nút hủy giữ font-medium họ nút phụ, nhãn và data-testid nguyên vẹn', () => {
    expect(dialog).toContain(
      'border border-[#768692] bg-white px-4 py-2 text-sm font-medium text-[#212b32]',
    );
    expect(dialog).toContain('data-testid="ocean-confirm-cancel"');
    expect(dialog).toContain('data-testid="ocean-confirm-ok"');
    expect(dialog).toContain('Thao tác phá hủy — cần xác nhận');
    expect(dialog).toContain('Cần xác nhận trước khi tiếp tục');
    expect(dialog).toContain('Nhấn phím Esc để hủy bỏ và quay lại màn hình trước.');
  });
});
