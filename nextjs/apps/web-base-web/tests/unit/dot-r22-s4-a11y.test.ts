import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { browsePageLabel } from '@/components/ServerPagedBrowse';

/**
 * Vòng 22 slice S4 web-base-web — a11y/form đợt tiếp cho các
 * component duyệt/panel dùng chung còn thiếu.
 * Quy trình sáu bước: (1) Planning: rà soát WCAG 2.2 AA + mẫu
 * HIS/EMR — vòng 20 đã phủ OrgsClient/SystemAppsClient, vòng
 * 21 phủ lưới BaseCrudClient; khoảng trống thật còn lại ở
 * ServerPagedBrowse/DiagnoseLookup/ChargeFeeBrowse là nút phân
 * trang không nêu trang đích và mất tiêu điểm khi vùng kết quả
 * bị thay bằng trạng thái tải, nút xóa từ khóa tự gỡ khỏi DOM,
 * panel hạng mục thu phí mở mà tiêu điểm không tới, danh sách
 * cơ sở ủy quyền cuộn dọc không tới được bằng bàn phím và ô
 * tích không nêu ứng dụng. Senior tự duyệt phạm vi chỉ nhãn
 * trình bày/tiêu điểm, không đổi nghiệp vụ, dữ liệu, route hay
 * API; (2) Review kế hoạch: chỉ năm component trên +
 * ClientsDataPanel + test này, không Shell.tsx/globals.css/
 * middleware/BaseCrudClient/OrgsClient/SystemAppsClient/docs
 * ma trận; (3) Development: helper thuần browsePageLabel dùng
 * chung ba khung duyệt, aria-label ngữ cảnh bắt đầu đúng chữ
 * nhìn thấy, trả tiêu điểm về ô tìm khi xóa từ khóa, về dòng
 * đếm kết quả sau tìm/chuyển trang, tới tiêu đề panel khi mở
 * hạng mục, vùng cuộn ủy quyền tabIndex 0 focus-visible ocean,
 * ô tích nêu cơ sở + ứng dụng; (4) Testing: test khóa này +
 * round20-s4 + round21-s4 + tsc phạm vi, không next build/
 * login/POST; (5) Review kết quả: đối chiếu Label in Name,
 * đích chạm 44px và tương phản AA ocean; (6) Publishing:
 * parent merge/push, worker chỉ commit trên nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const charge = read('src/components/ChargeFeeBrowse.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');
const all = [serverPaged, diagnose, charge, clients, appOrgAuth];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** Chữ trắng mờ alpha trên nền đặc (text-white/85 trên ocean-deep). */
function blendWhite(alpha: number, bg: string): string {
  const ch = [1, 3, 5].map((i) =>
    Math.round(alpha * 255 + (1 - alpha) * parseInt(bg.slice(i, i + 2), 16)),
  );
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

describe('vòng 22 S4: nhãn phân trang nêu trang đích và ngữ cảnh', () => {
  it('bắt đầu đúng chữ nhìn thấy, kèm trang đích và danh mục', () => {
    expect(browsePageLabel('prev', 2, 'danh mục chẩn đoán')).toBe(
      'Trang trước, tới trang 2 — danh mục chẩn đoán',
    );
    expect(browsePageLabel('next', 12, 'Hạng mục thu phí nhóm 04')).toBe(
      'Trang sau, tới trang 12 — Hạng mục thu phí nhóm 04',
    );
  });
  it('trang đích kẹp tối thiểu 1, số lẻ cắt phần thập phân, ngữ cảnh trống có lùi', () => {
    expect(browsePageLabel('prev', 0, 'nhóm thu phí')).toBe(
      'Trang trước, tới trang 1 — nhóm thu phí',
    );
    expect(browsePageLabel('next', 3.9, '  ')).toBe('Trang sau, tới trang 3 — danh mục');
    expect(browsePageLabel('next', Number.NaN, 'danh mục')).toBe(
      'Trang sau, tới trang 1 — danh mục',
    );
  });
  it('ba khung duyệt đều dùng helper, không còn nút phân trang trần', () => {
    expect(serverPaged).toContain("browsePageLabel('prev', page - 1, caption, page <= 1 ? 'first' : undefined)"); // vòng 33 S2
    expect(serverPaged).toContain("browsePageLabel('next', page + 1, caption, page >= totalPages ? 'last' : undefined)"); // vòng 33 S2
    expect(diagnose).toContain(
      "browsePageLabel('prev', page - 1, 'danh mục chẩn đoán', page <= 1 ? 'first' : undefined)", // vòng 33 S2
    );
    expect(diagnose).toContain(
      "browsePageLabel('next', page + 1, 'danh mục chẩn đoán', page >= totalPages ? 'last' : undefined)", // vòng 33 S2
    );
    expect(charge).toContain("browsePageLabel('prev', catPage - 1, 'nhóm thu phí', catPage <= 1 ? 'first' : undefined)"); // vòng 33 S2
    expect(charge).toContain("browsePageLabel('next', catPage + 1, 'nhóm thu phí', catPage >= totalCatPages ? 'last' : undefined)"); // vòng 33 S2
    expect(serverPaged).toContain('aria-label={`Phân trang ${caption}`}');
    expect(serverPaged).toContain('aria-label={`Điều kiện tìm kiếm: ${caption}`}');
  });
});

describe('vòng 22 S4: tiêu điểm không rơi khi kết quả bị thay hoặc nút tự gỡ', () => {
  it('tìm/chuyển trang xong về dòng đếm kết quả, tải đầu không cướp tiêu điểm', () => {
    for (const src of [serverPaged, diagnose, charge]) {
      expect(src).toContain('pendingResultFocusRef');
      expect(src).toContain('if (loading || !pendingResultFocusRef.current) return;');
      expect(src).toContain('tabIndex={-1}');
      expect(src).not.toMatch(/tabIndex=\{[1-9]/);
    }
    expect(serverPaged).toContain('(countRef.current ?? resultRef.current)?.focus();');
    expect(charge).toContain('(countRef.current ?? resultRef.current)?.focus();');
    expect(diagnose).toContain('totalRef.current?.focus();');
  });
  it('xóa từ khóa trả tiêu điểm về ô tìm ở cả bốn panel', () => {
    expect(diagnose).toContain('aria-label="Xóa từ khóa tìm kiếm chẩn đoán"');
    expect(charge).toContain('aria-label="Xóa từ khóa tìm kiếm nhóm thu phí"');
    expect(clients).toContain('aria-label="Xóa từ khóa tìm từ điển dùng chung"');
    expect(appOrgAuth).toContain('aria-label="Xóa từ khóa tìm cơ sở ủy quyền"');
    for (const src of [diagnose, charge, clients]) {
      expect(src).toContain('searchInputRef.current?.focus();');
    }
    expect(appOrgAuth).toContain('document.getElementById(searchId)?.focus();');
  });
  it('tải lại dữ liệu khởi tạo xong trả tiêu điểm về nút Tải lại', () => {
    expect(clients).toContain('pendingReloadFocusRef');
    expect(clients).toContain('reloadRef.current?.focus();');
    expect(clients).toContain('aria-label="Tải lại dữ liệu khởi tạo phía máy khách"');
  });
  it('phân trang nhóm thu phí tới biên về dòng trạng thái trang, trang giữa giữ nút', () => {
    expect(charge).toContain('function gotoCatPage(next: number)');
    expect(charge).toContain('if (next <= 1 || next >= totalCatPages)');
    expect(charge).toContain('pageStatusRef.current?.focus()');
  });
  it('mở panel hạng mục đưa tiêu điểm tới tiêu đề, nút dòng nối aria-controls', () => {
    expect(charge).toContain('aria-controls={active ? panelId : undefined}');
    expect(charge).toContain('<section id={panelId}');
    expect(charge).toContain('panelHeadingRef.current?.focus()');
    expect(charge).toContain('ref={panelHeadingRef} tabIndex={-1}');
  });
  it('từ khóa chẩn đoán quá dài đưa tiêu điểm về ô tìm để sửa ngay', () => {
    expect(diagnose).toContain('searchInputRef.current?.select();');
    expect(diagnose).toContain('aria-label="Thử tải lại danh mục chẩn đoán"');
    expect(diagnose).toContain('aria-label="Tìm kiếm chẩn đoán"');
  });
});

describe('vòng 22 S4: ủy quyền cơ sở theo dòng và vùng cuộn bàn phím', () => {
  it('danh sách cuộn dọc là điểm dừng tab có viền focus-visible ocean', () => {
    expect(appOrgAuth).toContain(
      'aria-label="Danh sách cơ sở ủy quyền, cuộn dọc để xem thêm cơ sở"',
    );
    expect(appOrgAuth).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
    expect(appOrgAuth).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('ô tích nêu tên cơ sở, mã và ứng dụng; nút hành động nêu ứng dụng', () => {
    expect(appOrgAuth).toContain(
      "aria-label={`${org.name}${org.code ? ` (${org.code})` : ''} — ủy quyền cho ứng dụng ${appName || 'đang chọn'}`}",
    );
    expect(appOrgAuth).toContain(
      "aria-label={`Lưu ủy quyền cơ sở cho ứng dụng ${appName || 'đang chọn'}`}",
    );
    expect(appOrgAuth).toContain(
      "aria-label={`Ủy quyền tất cả cơ sở cho ứng dụng ${appName || 'đang chọn'}`}",
    );
    expect(appOrgAuth).toContain(
      "aria-label={`Hủy tất cả ủy quyền cơ sở của ứng dụng ${appName || 'đang chọn'}`}",
    );
    expect(appOrgAuth).toContain(
      'accent-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });
  it('nút xóa điều kiện rỗng của khung duyệt server có nhãn và viền ocean', () => {
    expect(serverPaged).toContain('aria-label={`Xóa điều kiện tìm ${caption} và tải lại`}');
    expect(serverPaged).toContain('aria-label={`${searchLabel} — ${caption}`}');
  });
});

describe('vòng 22 S4: đích chạm 44px và tương phản AA ocean', () => {
  it('mọi nút/ô nhập sửa trong đợt này giữ đích chạm tối thiểu 44px', () => {
    for (const src of all) {
      expect(src).toContain('min-h-[44px]');
    }
    // Nút AppButton dùng chung cao tối thiểu 44px ở gói ui-web;
    // nút thuần trong đợt này tự khai cả hai chiều.
    expect(clients).toContain('min-h-[44px] min-w-[44px]');
    expect(appOrgAuth).toContain('min-h-[44px] min-w-[44px]');
    expect(serverPaged).toContain('min-h-[44px] min-w-[44px]');
    // Nhãn ô tích ủy quyền là đích chạm cả dòng; vòng 55 S3:
    // con trỏ theo điều kiện khóa busy/staleAuth.
    expect(appOrgAuth).toContain("flex min-h-[44px] ${busy || staleAuth ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[#f0f4f5]'} items-center gap-3");
  });
  it('chữ ocean trên trắng/xanh nhạt và chữ trắng trên gradient đạt AA 4.5:1', () => {
    // Token --his-ocean-* trong globals.css (chỉ đọc để đối chiếu).
    expect(contrast('#476274', '#ffffff')).toBeGreaterThanOrEqual(4.5); // text-muted/trắng
    expect(contrast('#476274', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // text-muted/tint
    expect(contrast('#476274', '#f4f9fc')).toBeGreaterThanOrEqual(4.5); // text-muted/bg
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // header/tint
    expect(contrast('#073b5c', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // deep/tint
    expect(contrast('#102a3c', '#ffffff')).toBeGreaterThanOrEqual(4.5); // text/trắng
    expect(contrast('#ffffff', '#0a5c8c')).toBeGreaterThanOrEqual(4.5); // trắng/primary
    expect(contrast('#ffffff', '#0a4d73')).toBeGreaterThanOrEqual(4.5); // trắng/header
    expect(contrast(blendWhite(0.85, '#073b5c'), '#073b5c')).toBeGreaterThanOrEqual(4.5);
  });
  it('chữ đỏ trạng thái và viền tiêu điểm đạt AA', () => {
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(4.5); // red-700/trắng
    expect(contrast('#ffffff', '#b91c1c')).toBeGreaterThanOrEqual(4.5); // trắng/red-700
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // red-800/red-50
    // Viền focus-visible ocean là thành phần giao diện: tối thiểu 3:1.
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrast('#0a5c8c', '#edf5fa')).toBeGreaterThanOrEqual(3);
    expect(contrast('#1283c3', '#ffffff')).toBeGreaterThanOrEqual(3);
  });
});
