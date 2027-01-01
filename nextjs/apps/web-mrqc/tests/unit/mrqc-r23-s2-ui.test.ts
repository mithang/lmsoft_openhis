import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 23 — S2 UI (chỉ src/app, không globals.css/src/lib):
 * màn chọn người dùng (/nguoi-dung/chon) fallback tên rỗng +
 * chống tràn mobile vì tên/mã dài liền chuỗi.
 *
 * Defect thật (bằng chứng đọc code nền 59a219c5a):
 * - src/lib/user-selector.ts ghi rõ text rỗng vẫn được giữ để UI
 *   hiện "Chưa có tên" (không phải danh tính), và cây + aria-label
 *   nút Bỏ chọn trong UserSelectorClient đều có fallback đó —
 *   riêng danh sách "Người dùng đã chọn" render {n.text} trần:
 *   người dùng tên rỗng hiện dòng trống (chỉ còn mã trong ngoặc,
 *   hoặc chỉ nút Bỏ chọn nếu không có mã), không biết đang bỏ ai
 *   bằng mắt dù aria-label có tên thay thế.
 * - Span tên/mã ở danh sách đã chọn và cả 3 chỗ trong cây
 *   (checkbox người dùng, tiêu đề nhóm, nút lá) không min-w-0/
 *   bẻ dòng: tên/mã gốc dài không khoảng trắng tràn ngang mobile,
 *   cây còn thụt ml-6 mỗi cấp nên càng hẹp (các span/dd khác
 *   trong portal đã có break-words + anywhere từ vòng 10/17/21).
 * Sửa tối thiểu tại class/fallback hiển thị, giữ nguyên dữ liệu,
 * hành vi chọn/bỏ chọn và focus vòng 22 S3. Mẫu 3 giữ nguyên:
 * trắng, một xanh #003087, chữ >= 14px, không gradient/đa màu.
 * Residual: mục tiêu chạm 32/36/40px trong màn này chưa nâng
 * 44px như phần còn lại của portal (thuộc lát a11y), tràn mobile
 * thật do web-checker đo sau build.
 */

const root = process.cwd();
const src = readFileSync(
  join(root, 'src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const lib = readFileSync(join(root, 'src/lib/user-selector.ts'), 'utf8');

const count = (needle: string) => src.split(needle).length - 1;

describe('MRQC r23 S2 — danh sách đã chọn có fallback tên rỗng như cây', () => {
  it('lib thật sự giữ text rỗng để UI hiện Chưa có tên', () => {
    expect(lib).toContain('text rỗng vẫn giữ (UI hiện "Chưa có tên"');
  });

  it('span tên trong danh sách đã chọn dùng cùng fallback, không render trần', () => {
    expect(src).toContain(
      "<span className=\"min-w-0 break-words [overflow-wrap:anywhere]\">\n                  {n.text || 'Chưa có tên'}",
    );
    // 4 chỗ hiển thị tên (đã chọn + checkbox + nhóm + lá) đều có
    // fallback; aria-label Bỏ chọn là chỗ thứ 5.
    expect(count("|| 'Chưa có tên'")).toBe(5);
  });
});

describe('MRQC r23 S2 — tên/mã dài liền chuỗi không tràn mobile', () => {
  it('cả 4 span tên/mã (đã chọn + 3 chỗ trong cây) bẻ chuỗi liền', () => {
    expect(
      count(
        'className="min-w-0 break-words [overflow-wrap:anywhere]"',
      ),
    ).toBe(2);
    expect(src).toContain(
      '<span className="min-w-0 break-words [overflow-wrap:anywhere] font-semibold text-slate-900">',
    );
    expect(src).toContain(
      '<span className="flex min-h-[44px] min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">', // vòng 29 S2: hàng lá 36px -> 44px
    );
  });

  it('hàng đã chọn: nút Bỏ chọn không bị tên dài ép/tràn theo', () => {
    expect(src).toContain(
      'className="min-h-[44px] shrink-0 rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"', // vòng 29 S2: nút Bỏ chọn 32px -> 44px + focus
    );
  });
});

describe('MRQC r23 S2 — mẫu 3 giữ nguyên ở màn chọn người dùng', () => {
  it('không chữ <14px, không gradient, xanh #003087, nền trắng', () => {
    expect(src).not.toMatch(/\btext-xs\b/);
    expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-3])px\]/);
    expect(src).not.toContain('gradient');
    expect(src).toContain('#003087');
    expect(src).toContain('bg-white');
  });
});
