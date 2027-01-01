import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 25 — S2 UI (chỉ src/app, trừ globals.css): màn chọn
 * người dùng là màn duy nhất trong src/app chưa theo chuẩn điều
 * khiển của các màn anh em (UsersClient, UserDetailClient, trang
 * tổng quan, error/not-found đều đích chạm 44px, ô nhập chữ 16px,
 * vòng focus #003087 rõ):
 * - Ô tìm theo tên/mã: min-h 40px + text-sm (14px) — iOS tự
 *   phóng to trang khi focus ô nhập dưới 16px, lệch hẳn ô tìm
 *   kiếm người dùng/tổng quan (44px + text-base); khung bọc
 *   min-w-[240px] cứng, không co được dưới 240px nên màn hẹp
 *   hơn ~272px (đệm trang) tràn ngang thay vì co lại.
 * - Ba nhãn tùy chọn cây, nút Tải lại, Xác nhận lựa chọn, Sao
 *   chép kết quả: đích chạm 40px; hàng checkbox người dùng và
 *   summary mở khoa: 36px — đều dưới chuẩn 44px của portal.
 * - Mọi điều khiển trên thiếu focus-visible (chỉ khung cây và
 *   tiêu đề danh sách đã chọn có), nút chính thiếu hover
 *   #00215C như các nút chính anh em; textarea kết quả text-sm
 *   cũng gây phóng to iOS khi chạm vào để sao chép thủ công.
 * Sửa tối thiểu tại class, giữ nguyên dữ liệu/hành vi/aria.
 * Mẫu 3 giữ nguyên: trắng, một xanh #003087, chữ >= 14px.
 * Residual: nút "Bỏ chọn" 32px và hàng lá không checkbox 36px
 * bị test vòng 23 (mrqc-r23-s2-ui) ghim nguyên văn class, ngoài
 * phạm vi vòng này (chỉ test mới) — cần vòng sau sửa cả test
 * vòng 23 rồi nâng hai đích này lên 44px.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const selector = read('src/app/nguoi-dung/chon/UserSelectorClient.tsx');
const users = read('src/app/nguoi-dung/UsersClient.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]';

describe('MRQC r25 S2 — tiền lệ chuẩn điều khiển ở màn người dùng còn nguyên', () => {
  it('UsersClient giữ ô tìm 44px + text-base + vòng focus', () => {
    expect(users).toContain(
      'className="min-h-[44px] w-full min-w-0 rounded-md border border-slate-300 px-3 text-base outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
    );
  });
});

describe('MRQC r25 S2 — ô tìm chọn người dùng không phóng to iOS, không tràn màn hẹp', () => {
  it('khung bọc co được dưới 240px thay vì min-w cứng', () => {
    expect(selector).toContain('<div className="min-w-0 flex-1 basis-[240px]">');
    expect(selector).not.toContain('min-w-[240px]');
  });

  it('ô tìm 44px, chữ 16px, đủ chốt bề rộng và vòng focus như màn anh em', () => {
    expect(selector).toContain(
      'className="mt-1 min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-[#D0D7DE] bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
    );
  });
});

describe('MRQC r25 S2 — đích chạm 44px + focus rõ ở chọn người dùng', () => {
  it('ba nhãn tùy chọn cây lên 44px', () => {
    expect(count(selector, 'className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800"')).toBe(3);
  });

  it('nút Tải lại khi lỗi lên 44px, có focus-visible', () => {
    expect(selector).toContain(
      `className="mt-2 min-h-[44px] rounded-md border border-red-300 bg-white px-3 py-1 font-medium text-red-900 ${FOCUS}"`,
    );
  });

  it('nút Xác nhận lựa chọn 44px, hover xanh đậm, focus-visible', () => {
    expect(selector).toContain(
      `className={\`min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C] ${FOCUS}\${loading ? ' cursor-not-allowed opacity-50' : ''}\`}`,
    );
  });

  it('nút Sao chép kết quả 44px, có focus-visible', () => {
    expect(selector).toContain(
      `className="min-h-[44px] rounded-md border border-[#D0D7DE] bg-white px-3 py-1 text-sm font-medium text-[#003087] ${FOCUS}"`,
    );
  });

  it('hàng checkbox người dùng và summary mở khoa lên 44px, summary có focus-visible', () => {
    expect(selector).toContain('<label className="flex min-h-[44px] items-center gap-2">');
    expect(selector).toContain(
      `<summary className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md ${FOCUS}">`,
    );
  });

  it('không còn đích chạm 40px/36px ngoài hai chỗ test vòng 23 ghim (residual)', () => {
    expect(count(selector, 'min-h-[40px]')).toBe(0);
    // Chỉ còn hàng lá không checkbox (36px) bị ghim ở vòng 23.
    expect(count(selector, 'min-h-[36px]')).toBe(1);
    expect(selector).toContain(
      '<span className="flex min-h-[36px] min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">',
    );
  });
});

describe('MRQC r25 S2 — textarea kết quả không phóng to iOS khi sao chép thủ công', () => {
  it('chữ 16px, đủ chốt bề rộng, vòng focus', () => {
    expect(selector).toContain(
      'className="mt-1 w-full min-w-0 max-w-full rounded-md border border-[#D0D7DE] bg-slate-50 px-3 py-2 font-mono text-base text-slate-900 outline-none focus:border-[#003087] focus:ring-2 focus:ring-[#003087]"',
    );
  });
});
