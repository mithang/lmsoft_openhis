import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 36 — S2 UI mẫu 3, chỉ src/components.
 * Bốn component chưa được vòng 32–35 chạm: LogoutButton,
 * NoticeGroups, NoticeTabs, UnreadNoticeBadge. Rà tại nền 8216582fc:
 * - UnreadNoticeBadge: viên thuốc có break-all (vòng 30) nhưng nút
 *   menu Shell chứa badge dùng whitespace-nowrap, thuộc tính này
 *   kế thừa xuống chữ số và vô hiệu hóa bẻ dòng — số chưa đọc rất
 *   lớn (chuỗi liền) ép mục menu shrink-0 tràn ngang mobile.
 *   Chữ số cần span riêng whitespace-normal + break-all.
 * - LogoutButton: AppButton gốc chỉ có min-h 44px, className truyền
 *   vào chưa có min-w 44px/max-w-full/bẻ nhãn — đích chạm ngang
 *   không được khóa và nhãn "Đang xử lý…" không co theo header hẹp.
 * - NoticeTabs: hai nút tab có min-h 44px nhưng chưa min-w 44px;
 *   hàng tablist chưa min-w-0/max-w-full.
 * - NoticeGroups: khung bọc chỉ có mt-4, chưa min-w-0/max-w-full
 *   như khung NoticeTabs — bảng nhóm bên trong có thể ép tràn.
 * Ô rỗng/chữ nhập đã đúng sẵn và khóa lại ở đây: ô rỗng qua
 * ManageBrowse hiện gạch + chữ ẩn "Không có dữ liệu", tiêu đề
 * rỗng tiếng Việt có dấu ở cả hai màn; bốn component không có ô
 * nhập trực tiếp, ô tìm client của ManageBrowse là text-base
 * (16px) nên iOS không tự phóng to khi chạm vào.
 * Mẫu 3 giữ nguyên: trắng chủ đạo, một xanh #003087, không
 * gradient/đa màu trang trí, tiếng Việt có dấu.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const logout = read('src/components/LogoutButton.tsx');
const groups = read('src/components/NoticeGroups.tsx');
const tabs = read('src/components/NoticeTabs.tsx');
const badge = read('src/components/UnreadNoticeBadge.tsx');
const browse = read('src/components/ManageBrowse.tsx');
const shell = read('src/components/Shell.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('MRQC r36 S2 — UnreadNoticeBadge số lớn không tràn menu mobile', () => {
  it('nút menu Shell chứa badge đúng là whitespace-nowrap (nguyên nhân)', () => {
    expect(shell).toContain('whitespace-nowrap border-b-2 px-3 py-2');
    expect(shell).toContain("<UnreadNoticeBadge />");
  });

  it('chữ số có span riêng gỡ nowrap kế thừa và bẻ chuỗi liền', () => {
    expect(badge).toContain('<span className="whitespace-normal break-all">({count})</span>');
  });

  it('viên thuốc giữ xanh mẫu 3 và chữ ẩn tiếng Việt có dấu', () => {
    expect(badge).toContain('bg-[#003087]');
    expect(badge).toContain('{count} tin chưa đọc');
  });
});

describe('MRQC r36 S2 — LogoutButton đích chạm và co ngang', () => {
  it('nút khóa min-w 44px, co theo bề ngang và bẻ nhãn dài', () => {
    expect(logout).toContain(
      "className={`min-w-[44px] max-w-full whitespace-normal break-words [overflow-wrap:anywhere] ${busy ? 'cursor-not-allowed opacity-50' : ''}`}",
    );
  });

  it('nhãn và lỗi tiếng Việt có dấu giữ nguyên', () => {
    expect(logout).toContain("{busy ? 'Đang xử lý…' : 'Đăng xuất'}");
    expect(logout).toContain('Chưa đăng xuất được — phiên có thể vẫn còn. Vui lòng thử lại.');
  });
});

describe('MRQC r36 S2 — NoticeTabs/NoticeGroups đích chạm và khung co', () => {
  it('hai nút tab đều khóa min-w 44px ngoài min-h 44px sẵn có', () => {
    expect(count(tabs, 'min-h-[44px] max-w-full break-words [overflow-wrap:anywhere]')).toBe(2);
    expect(count(tabs, "} min-w-[44px]`}")).toBe(2);
  });

  it('hàng tablist co được trong bề ngang màn hình', () => {
    expect(tabs).toContain('className="flex min-w-0 max-w-full flex-wrap gap-1"');
  });

  it('khung NoticeGroups co được như khung NoticeTabs', () => {
    expect(groups).toContain('<div className="mt-4 min-w-0 max-w-full" data-testid="notice-groups">');
  });
});

describe('MRQC r36 S2 — ô rỗng và chữ nhập đã đúng, khóa regression', () => {
  it('ô rỗng hiện gạch cho mắt, chữ tiếng Việt cho trình đọc', () => {
    expect(browse).toContain('<span className="sr-only">Không có dữ liệu</span>');
    expect(groups).toContain('emptyTitle="Chưa có nhóm thông báo"');
    expect(tabs).toContain('emptyTitle="Không có tin chưa đọc"');
    expect(tabs).toContain('emptyTitle="Không có tin chờ xử lý"');
  });

  it('bốn component không ô nhập trực tiếp; ô tìm dùng chung 16px', () => {
    for (const src of [logout, groups, tabs, badge]) {
      expect(src).not.toMatch(/<input|<select|<textarea/);
      expect(src).not.toMatch(/\btext-xs\b/);
      expect(src).not.toMatch(/text-\[(?:[0-9]|1[0-5])px\]/);
    }
    expect(browse).toContain(
      'className="min-h-[44px] w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 text-base',
    );
  });

  it('mẫu 3: một xanh #003087, không gradient', () => {
    for (const src of [logout, groups, tabs, badge]) {
      expect(src).not.toContain('gradient');
    }
    expect(tabs).toContain('bg-[#003087] text-white');
    expect(badge).toContain('bg-[#003087]');
  });
});
