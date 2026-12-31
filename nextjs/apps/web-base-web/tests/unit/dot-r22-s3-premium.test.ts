import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 22 slice S3 web-base-web — premium ocean cho họ quản trị ủy
 * quyền cơ sở cho ứng dụng (AppOrgAuthClient, trang /ung-dung/co-so).
 * Quy trình: Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push).
 *
 * Planning: rà các họ chưa nâng cấp — OrgsClient đã không còn được
 * trang nào dùng (trang /co-so dùng TopOrgsClient) nên loại; họ
 * clientPaging (S1) và lưới chẩn đoán (S2) tránh theo phân công;
 * SystemAppsClient đã làm vòng 20. AppOrgAuthClient là họ quản trị
 * còn phẳng nhất đang dùng thật: vùng chọn ứng dụng/tìm cơ sở không
 * thẻ, ô tìm không biểu tượng, số đếm chữ thường, dòng cơ sở chỉ
 * tên + mã mờ, không huy hiệu trạng thái, thanh hành động trần.
 * Nghiên cứu mẫu sẵn có: docs/ux-redesign-senior-approve.md mục 3.3
 * (quản trị tổ chức kiểu Okta/Azure AD, mã là danh tính, trạng thái
 * hiệu lực là vòng đời) + mẫu vòng 20/21 S3 (thẻ trắng vạch
 * gradient, chip mã, huy hiệu trạng thái bằng chữ, đỏ chỉ cho lỗi).
 * Review (senior tự phê duyệt): xanh nước biển #073B5C/#0A4D73/
 * #0A5C8C + trắng sạch, nghiêm túc HIS; thẻ chọn ứng dụng vạch
 * gradient + huy hiệu "Quản trị ủy quyền", ô tìm biểu tượng kính
 * lúp, số đếm huy hiệu số đếm huy hiệu, dòng cơ sở biểu tượng tòa nhà +
 * chip mã + huy hiệu "Đã ủy quyền/Chưa ủy quyền" theo checkstate
 * đã lưu đặt NGOÀI nhãn ô tích (không đổi tên truy cập, không mạo
 * danh lựa chọn chưa lưu), dòng đang tích nền xanh nhạt, thanh
 * hành động thành thẻ. Không đổi API, nghiệp vụ, route,
 * data-testid, không POST mới; đích chạm tối thiểu 44px, tương
 * phản AA.
 */
const src = readFileSync('src/components/AppOrgAuthClient.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 22 S3 chọn ứng dụng mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('vùng chọn trắng/xám mẫu 3, không gradient/huy hiệu, nhãn có dấu', () => {
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('absolute inset-x-0 top-0');
    expect(src).toContain('aria-label="Ủy quyền cơ sở cho ứng dụng"');
    expect(src).toContain('Tìm cơ sở (tên / mã)');
  });

  it('ô tìm cơ sở 44px viền xám + focus #003087', () => {
    expect(src).toContain('data-testid="app-org-auth-search"');
    expect(src).toContain('min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white px-3');
    expect(src).toContain('focus:ring-2 focus:ring-[#003087]');
    expect(src).toContain('focus-visible:outline-[#003087]');
  });
});

describe('vòng 22 S3 số đếm và dòng cơ sở', () => {
  it('số đếm là chữ thường, giữ nguyên câu đếm và phân biệt đã lưu/chưa lưu', () => {
    expect(src).toContain('data-testid="app-org-auth-count"');
    expect(src).toContain('Đã ủy quyền {savedAuthCount(orgs)} / {orgs.length} cơ sở');
    expect(src).toContain('đang chọn {checked.size} cơ sở');
    expect(src).toContain('có thay đổi chưa lưu');
    expect(src).toContain('data-testid="app-org-auth-count"');
  });

  it('dòng cơ sở: tên + mã mono chữ thường, ô tích accent #003087', () => {
    expect(src).toContain('hover:bg-[#f0f4f5] focus-within:outline-2');
    expect(src).toContain('ml-2 break-all font-mono text-[13px] font-medium text-[#4c6272]');
    expect(src).toContain('accent-[#003087]');
    expect(src).toContain('aria-label={`${org.name}');
  });

  it('thanh hành động trắng mẫu 3, giữ nguyên nút và khóa aria-disabled', () => {
    expect(src).toContain('mt-3 flex flex-wrap gap-2');
    expect(src).toContain('rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white');
    for (const id of ['app-org-auth-save', 'app-org-auth-all', 'app-org-auth-cancel-all']) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    expect(src).toContain('aria-disabled={busy || !dirty || staleAuth}'); // vòng 32 S3: aria-disabled thay disabled gốc, cùng điều kiện khóa
  });
});

describe('vòng 22 S3 không đổi nghiệp vụ và tương phản AA', () => {
  it('giữ nguyên action API, không POST mới ngoài ba action ghi cũ', () => {
    const posts = [...src.matchAll(/runWrite\('([A-Za-z_]+)'/g)].map((m) => m[1]);
    expect(posts.sort()).toEqual([
      'Application_AuthAllOrganize',
      'Application_AuthCancelAllOrganize',
      'Application_UpdateAuthOrganizeList',
    ]);
    expect(src).toContain("bffGet('Organize_GetAuthOrganizeList'");
    expect(src).toContain("bffGet('Application_GetGridJson'");
    expect((src.match(/method: 'POST'/g) ?? []).length).toBe(1);
  });

  it('mọi cặp chữ/nền mới đạt tương phản AA (>= 4.5)', () => {
    // Bảng màu mẫu 3: #003087, mực #212b32, phụ #4c6272, nền #f0f4f5.
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991b1b', 'fef2f2')).toBeGreaterThanOrEqual(4.5); // lỗi nhóm red-800/red-50
  });

  it('đích chạm: nhãn dòng cơ sở và nút tối thiểu 44px', () => {
    expect(src).toContain('flex min-h-[44px] cursor-pointer items-center gap-3');
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(10);
  });
});
