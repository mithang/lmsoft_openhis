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

describe('vòng 29 S2 hồ sơ người dùng mẫu 3 (cập nhật vòng 38 S4, vòng 72 S2)', () => {
  it('thẻ định danh trắng phẳng full màn hình, dòng phân loại xanh, phạm vi chữ', () => {
    expect(src).toContain('Quản trị · Hồ sơ người dùng');
    expect(src).toContain('Chỉ đọc · Dữ liệu thật');
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('var(--his-ocean-');
    expect(src).not.toContain('#073B5C');
    expect(src).not.toContain('#0A4D73');
    expect(src).toContain(
      'w-full max-w-none rounded-[2px] border border-[#D0D7DE] bg-white p-5 shadow-none',
    );
    expect(src).toContain('text-xs font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(src).not.toContain('bg-[#1283C3]');
  });

  it('trường hồ sơ thành thẻ nhỏ trắng viền xám trong panel trắng', () => {
    expect(src).toContain('aria-label="Thông tin hồ sơ người dùng"');
    expect(src).toContain(
      'grid grid-cols-1 gap-3 rounded-[2px] border border-[#D0D7DE] bg-white p-4 shadow-none sm:grid-cols-2',
    );
    expect(src).toContain(
      'flex min-h-[44px] min-w-0 flex-col justify-center gap-0.5 rounded-[2px] border border-[#D0D7DE] bg-white px-4 py-3 shadow-none',
    );
    for (const label of ['Tài khoản', 'Tên nhân viên', 'Mã nhân viên', 'Khoa', 'Tên tổ chức', 'Ngôn ngữ', 'Trạng thái khóa']) {
      expect(src).toContain(`label="${label}"`);
    }
  });

  it('vai trò và phiên thành thẻ trắng phân cấp, đếm vi-VN, trạng thái viền liền vạch trái (vòng 72 S2 bỏ viền đứt)', () => {
    expect(src).toContain('Phân quyền · Chỉ đọc');
    expect(src).toContain('Đăng nhập · Chỉ đọc');
    expect(src).toContain("{roles.length.toLocaleString('vi-VN')} vai trò");
    expect(src).toContain('aria-live="polite"');
    // Vòng 72 S2: hết viền đứt xám, hộp trạng thái viền liền
    // mỏng + vạch trái một xanh (đỏ chỉ lỗi tải vai trò).
    expect(src).not.toContain('border-dashed');
    expect(
      (src.match(/border border-\[#D0D7DE\] border-l-4 border-l-\[#003087\] bg-white/g) ?? []).length,
    ).toBeGreaterThanOrEqual(3);
    expect(src).toContain('border-l-4 border-l-[#B91C1C] bg-white');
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

  it('nhãn phạm vi, thẻ trường, chip vai trò tối thiểu 44px, không còn 32px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(8);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).toContain('focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]');
  });

  it('cặp chữ/nền mẫu 3 dùng trong hồ sơ đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('42525E', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('5A6B76', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('B91C1C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991B1B', 'FEF2F2')).toBeGreaterThanOrEqual(4.5);
  });
});
