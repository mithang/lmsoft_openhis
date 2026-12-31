import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 89 S2 web-base-web — UI mẫu 3 trong src/app +
 * src/components (trừ globals.css): top bar #003087, menu
 * ngang không sidebar, trắng nghiêm túc một xanh, full màn
 * hình, không gradient/chip màu/chữ dưới 14px.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét nền 83cf8c774): gradient/chữ dưới
 * 14px = 0; shadow-lg duy nhất là menu thả xuống Shell (chủ
 * đích từ vòng 39, giữ). Defect thật còn sót trong Shell:
 * - Chữ ẩn "(nhóm đang xem)" bị lặp hai lần trong cùng một
 *   summary menu máy tính (trình đọc màn hình đọc trùng),
 *   trong khi tiêu đề nhóm ở menu điện thoại không có chữ ẩn
 *   này và cũng không đổi màu một xanh như nhóm đang xem ở
 *   menu máy tính — người dùng điện thoại không phân biệt
 *   được nhóm đang xem ngoài mục con. Senior tự duyệt: giữ
 *   một bản ở menu máy tính, chuyển bản trùng sang tiêu đề
 *   nhóm điện thoại kèm chữ nhóm màu #003087 khi đang xem
 *   (tổng số vẫn 2, đúng khóa vòng 52 "ở cả hai menu").
 * - Đường dẫn phân cấp ở trang chủ là span chữ thường cao
 *   ~20px, còn trang con có liên kết min-h-[44px] nên hàng
 *   cao 44px: nội dung nhảy ~24px khi chuyển trang chủ ↔
 *   trang con. Senior tự duyệt: span trang chủ cũng
 *   inline-flex min-h-[44px] items-center như liên kết.
 * Không đổi logic/route/aria-current/data-testid/màu nền;
 * không thêm chữ hiển thị mới. Residual ngoài phạm vi test
 * này (cần cập nhật test cũ khóa chuỗi/S5 nên không chạm
 * trong slice chỉ sửa UI + test vòng 89): transition trần
 * x46 ở 12 tệp components, hover:text-[#212b32] duy nhất ở
 * chân trang Shell, tracking-[0.08em] x4 ở DetailGroups/
 * VisitNumChart — ghi để vòng sau xử lý kèm test stale.
 * Chưa kiểm trình duyệt trong slice — web-checker xác nhận
 * sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx')
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  .split('\n')
  .filter((line) => !line.trimStart().startsWith('//'))
  .join('\n');

describe('vòng 89 S2 — nhóm đang xem ở cả hai menu và breadcrumb không nhảy bố cục', () => {
  it('chữ ẩn "(nhóm đang xem)" đúng một lần ở menu máy tính, một lần ở menu điện thoại', () => {
    expect(shell.match(/\(nhóm đang xem\)/g)).toHaveLength(2);
    const mobileNav = shell.indexOf('Điều hướng chính Base Web trên điện thoại');
    expect(mobileNav).toBeGreaterThan(0);
    const beforeMobile = shell.slice(0, mobileNav);
    const afterMobile = shell.slice(mobileNav);
    expect(beforeMobile.match(/\(nhóm đang xem\)/g)).toHaveLength(1);
    expect(afterMobile.match(/\(nhóm đang xem\)/g)).toHaveLength(1);
    // Đếm theo hai phía mốc menu điện thoại ở trên đã chứng
    // minh không còn hai bản trùng trong summary máy tính.
  });

  it('tiêu đề nhóm điện thoại đổi một xanh #003087 khi là nhóm đang xem', () => {
    expect(shell).toContain(
      "current?.group === g.group ? 'text-[#003087]' : ''",
    );
    expect(shell).toContain('his-nav-group px-4 pb-1 pt-2 text-sm font-bold uppercase tracking-wide text-[#4c6272]');
  });

  it('breadcrumb trang chủ cao 44px như liên kết trang con, hết nhảy bố cục', () => {
    expect(shell).toContain(
      '<span aria-current="page" className="inline-flex min-h-[44px] items-center font-semibold text-[#212b32]">',
    );
    expect(shell).not.toContain(
      '<span aria-current="page" className="font-semibold text-[#212b32]">',
    );
  });

  it('bất biến mẫu 3 của Shell giữ nguyên', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('hidden w-full lg:block');
    expect(shell).toContain('his-main w-full min-w-0 flex-1 overflow-x-clip px-4 py-4 sm:px-6 sm:py-6');
    expect(shell).not.toContain('mx-auto');
    expect(shell).not.toMatch(/bg-gradient|text-xs\b|text-\[(?:[0-9]|1[0-3])px\]/);
  });
});
