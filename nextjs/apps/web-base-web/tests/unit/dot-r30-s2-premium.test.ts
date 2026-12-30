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

describe('vòng 30 S2 danh sách người dùng premium ocean', () => {
  it('đầu bộ lọc có dòng phân loại, huy hiệu phạm vi, vạch gradient token', () => {
    expect((src.match(/Quản trị · Người dùng/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(src).toContain('Dữ liệu thật · Chỉ đọc');
    expect(
      (src.match(/absolute inset-x-0 top-0 h-1 bg-\[image:var\(--his-gradient-primary\)\]/g) ?? [])
        .length,
    ).toBeGreaterThanOrEqual(4);
    expect(src).not.toContain('#1283C3');
    expect(src).not.toContain('#F4F9FC');
  });

  it('KPI và dòng đếm định dạng vi-VN từ dữ liệu thật, giữ ý phạm vi', () => {
    expect(src).toContain("{total.toLocaleString('vi-VN')}");
    expect(src).toContain("{rows.length.toLocaleString('vi-VN')}");
    expect(src).toContain("{lockedOnPage.toLocaleString('vi-VN')}");
    expect(src).toContain('Theo điều kiện lọc hiện tại');
    expect(src).toContain('Chỉ tính các dòng đang hiển thị');
    expect(src).toContain('bg-[var(--his-ocean-bg)]');
    expect(src).toContain('aria-label="Tổng quan người dùng"');
  });

  it('cột khoa/tổ chức/trạng thái thành chip 44px, chữ trạng thái giữ nguyên', () => {
    expect(src).toContain('flex h-11 w-11 shrink-0 items-center justify-center rounded-full');
    expect(src).toContain(
      'inline-flex min-h-[44px] items-center rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2.5 py-1 font-mono',
    );
    expect(src).toContain(
      'inline-flex min-h-[44px] max-w-full items-center rounded-full border border-[var(--his-ocean-border)] bg-white px-3.5 py-1.5',
    );
    expect(src).toContain("{r.locked === true ? 'bg-red-700' : 'bg-[image:var(--his-gradient-primary)]'}");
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

  it('huy hiệu, chip, thẻ tối thiểu 44px, không còn 32px/36px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(15);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).not.toContain('h-9 w-9');
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
  });

  it('cặp chữ/nền ocean dùng trong danh sách đạt AA ≥ 4.5:1', () => {
    // deep/header/primary/chữ phụ trên trắng, nền trang và tint; đỏ khóa trên đỏ nhạt.
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A5C8C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('102A3C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991B1B', 'FEF2F2')).toBeGreaterThanOrEqual(4.5);
  });
});
