import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 30 slice S2 web-base-web — premium ocean họ danh sách
 * người dùng (UsersClient, trang /quan-tri/nguoi-dung).
 * Quy trình: Planning → Review → Development → Testing → Review
 * → Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round30-s2-premium.md: họ này chưa
 * có slice premium riêng vòng 13–29 (vòng 29 S2 chỉ hồ sơ chi
 * tiết), tránh đổi mật khẩu/Shell/CSRF/catalog/session/docs matrix.
 * Không đổi API, nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync('src/app/quan-tri/nguoi-dung/UsersClient.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 30 S2 danh sách người dùng mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('đầu bộ lọc trắng phẳng, dòng phân loại xanh, phạm vi chữ, không gradient', () => {
    expect((src.match(/Quản trị · Người dùng/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(src).toContain('Dữ liệu thật · Chỉ đọc');
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('var(--his-ocean-');
    expect(src).not.toContain('#073B5C');
    expect(src).not.toContain('#0A4D73');
    expect(src).toContain(
      'flex flex-wrap items-end gap-3 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none',
    );
    // Vòng 88 S2: dòng phân loại về chuẩn tracking-[0.14em] chung của src/app.
    expect(src).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(src).not.toContain('#1283C3');
    expect(src).not.toContain('#F4F9FC');
  });

  it('KPI và dòng đếm định dạng vi-VN từ dữ liệu thật, giữ ý phạm vi', () => {
    expect(src).toContain("{total.toLocaleString('vi-VN')}");
    expect(src).toContain("{rows.length.toLocaleString('vi-VN')}");
    expect(src).toContain("{lockedOnPage.toLocaleString('vi-VN')}");
    expect(src).toContain('Theo điều kiện lọc hiện tại');
    expect(src).toContain('Chỉ tính các dòng đang hiển thị');
    expect(src).toContain('min-h-[44px] rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none');
    expect(src).toContain('aria-label="Tổng quan người dùng"');
  });

  it('cột khoa/tổ chức/trạng thái thành chữ căn trái hết ô (vòng 77 S2 bỏ chip hộp), chữ trạng thái giữ nguyên', () => {
    expect(src).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white');
    expect(src).toContain(
      'min-w-0 break-words font-mono text-sm font-semibold text-[#003087]',
    );
    expect(src).toContain(
      'flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left font-medium text-[#003087]',
    );
    expect(src).toContain("r.locked === true ? 'h-2 w-2 shrink-0 rounded-full bg-red-700' : 'h-2 w-2 shrink-0 rounded-full bg-[#003087]'");
    expect(src).toContain("{lockText(r.locked)}");
    expect(src).toContain('Nguồn: danh sách người dùng từ hệ thống gốc.');
  });

  it('đang tải/lỗi/rỗng phân biệt rõ, giữ nguyên câu chữ', () => {
    expect(src).toContain('data-testid="nguoi-dung-loading"');
    expect(src).toContain('label="Đang tải danh sách người dùng…"');
    expect(src).toContain('data-testid="nguoi-dung-error"');
    expect(src).toContain('title="Không tải được danh sách người dùng"');
    expect(src).toContain("'Không tìm thấy người dùng nào'");
    expect(src).toContain("'Chưa có người dùng nào'");
  });
});

describe('vòng 30 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, nhãn truy cập, endpoint đọc và không POST mới', () => {
    for (const id of [
      'nguoi-dung-search',
      'nguoi-dung-dept',
      'nguoi-dung-search-btn',
      'nguoi-dung-sort',
      'nguoi-dung-count',
      'nguoi-dung-table',
      'nguoi-dung-pagination',
      'nguoi-dung-prev',
      'nguoi-dung-next',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    expect(src).toContain('aria-label="Bộ lọc danh sách người dùng"');
    expect(src).toContain('fetch(`/api/nguoi-dung?${params.toString()}`');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
  });

  it('nhãn, thẻ tối thiểu 44px, không còn 32px/36px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(15);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).not.toContain('h-9 w-9');
    expect(src).toContain('focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]');
  });

  it('cặp chữ/nền mẫu 3 dùng trong danh sách đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('5A6B76', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('B91C1C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991B1B', 'FEF2F2')).toBeGreaterThanOrEqual(4.5);
  });
});
