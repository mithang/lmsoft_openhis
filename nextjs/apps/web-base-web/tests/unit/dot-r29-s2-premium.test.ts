import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 29 slice S2 web-base-web — premium ocean họ hồ sơ chi tiết
 * người dùng (UserDetailClient, trang /quan-tri/nguoi-dung/[account]).
 * Quy trình: Planning → Review → Development → Testing → Review
 * → Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round29-s2-premium.md: họ này chưa
 * có slice premium riêng vòng 13–28, tránh Shell/doi-mat-khau.
 * Không đổi API, nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync(
  'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  'utf8',
);

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 29 S2 hồ sơ người dùng premium ocean', () => {
  it('thẻ định danh có dòng phân loại, huy hiệu phạm vi, vạch gradient token', () => {
    expect(src).toContain('Quản trị · Hồ sơ người dùng');
    expect(src).toContain('Chỉ đọc · Dữ liệu thật');
    expect(
      (src.match(/absolute inset-x-0 top-0 h-1 bg-\[image:var\(--his-gradient-primary\)\]/g) ?? [])
        .length,
    ).toBeGreaterThanOrEqual(3);
    expect(src).not.toContain('bg-[#1283C3]');
  });

  it('trường hồ sơ thành thẻ nhỏ vạch trái trong panel xanh rất nhạt', () => {
    expect(src).toContain('aria-label="Thông tin hồ sơ người dùng"');
    expect(src).toContain(
      'grid grid-cols-1 gap-3 rounded-2xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)]',
    );
    expect(src).toContain(
      'border-l-4 border-l-[var(--his-ocean-primary)] bg-white px-4 py-3',
    );
    for (const label of ['Tài khoản', 'Tên nhân viên', 'Mã nhân viên', 'Khoa', 'Tên tổ chức', 'Ngôn ngữ', 'Trạng thái khóa']) {
      expect(src).toContain(`label="${label}"`);
    }
  });

  it('vai trò và phiên thành thẻ phân cấp, đếm vi-VN, trạng thái khung viền đứt', () => {
    expect(src).toContain('Phân quyền · Chỉ đọc');
    expect(src).toContain('Đăng nhập · Chỉ đọc');
    expect(src).toContain("{roles.length.toLocaleString('vi-VN')} vai trò");
    expect(src).toContain('aria-live="polite"');
    expect(
      (src.match(/border border-dashed border-\[var\(--his-ocean-accent\)\]/g) ?? []).length,
    ).toBeGreaterThanOrEqual(4);
    expect(src).toContain('Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.');
    expect(src).toContain('Không có điểm cuối nào trả thông tin phiên đăng nhập.');
    expect(src).toContain('Nguồn: hồ sơ người dùng từ hệ thống gốc.');
  });
});

describe('vòng 29 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, nhãn truy cập, endpoint đọc và không POST mới', () => {
    expect(src).toContain('data-testid="nguoi-dung-detail"');
    expect(src).toContain('data-testid="nguoi-dung-detail-error"');
    expect(src).toContain('data-testid="nguoi-dung-detail-loading"');
    expect(src).toContain('data-testid="nguoi-dung-roles"');
    expect(src).toContain('data-testid="nguoi-dung-sessions"');
    expect(src).toContain('aria-label="Định danh người dùng"');
    expect(src).toContain('fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`');
    expect(src).toContain('fetch(`/api/base?action=Role_GetRoleList&userId=${encodeURIComponent(userId)}`');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
  });

  it('huy hiệu, thẻ trường, chip vai trò tối thiểu 44px, không còn 32px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(8);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
  });

  it('cặp chữ/nền ocean dùng trong hồ sơ đạt AA ≥ 4.5:1', () => {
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
