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

describe('vòng 22 S3 thẻ chọn ứng dụng premium ocean', () => {
  it('thẻ trắng vạch gradient, huy hiệu quản trị ủy quyền, hướng dẫn có dấu', () => {
    expect(src).toContain('absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]');
    expect(src).toContain('Quản trị ủy quyền');
    expect(src).toContain('Chọn ứng dụng rồi tích các cơ sở được ủy quyền truy cập');
    expect(src).toContain('Lọc danh sách cơ sở bên dưới theo một phần tên hoặc mã; tích chọn vẫn giữ nguyên khi lọc.');
  });

  it('ô tìm cơ sở có biểu tượng kính lúp trang trí, đệm trái, 44px + focus ocean', () => {
    expect(src).toContain('pointer-events-none absolute inset-y-0 left-3 flex items-center');
    expect(src).toContain('data-testid="app-org-auth-search"');
    expect(src).toContain('pl-11');
    expect(src).toContain('min-h-[44px]');
    expect(src).toContain('focus:ring-[var(--his-ocean-accent)]');
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
  });
});

describe('vòng 22 S3 số đếm và dòng cơ sở', () => {
  it('số đếm dạng huy hiệu vạch trái, giữ nguyên câu đếm và phân biệt đã lưu/chưa lưu', () => {
    expect(src).toContain('data-testid="app-org-auth-count"');
    expect(src).toContain('Đã ủy quyền {savedAuthCount(orgs)} / {orgs.length} cơ sở');
    expect(src).toContain('đang chọn {checked.size} cơ sở');
    expect(src).toContain('có thay đổi chưa lưu');
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)]');
  });

  it('dòng cơ sở: biểu tượng tòa nhà, chip mã, huy hiệu trạng thái đã lưu ngoài nhãn ô tích', () => {
    expect(src).toContain('has-[:checked]:bg-[var(--his-ocean-tint)]');
    expect(src).toContain('rounded-md border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-2 py-1 align-middle font-mono');
    expect(src).toContain("{org.checked ? 'Đã ủy quyền' : 'Chưa ủy quyền'}");
    // Huy hiệu phải nằm sau thẻ đóng nhãn để tên truy cập của ô
    // tích vẫn chỉ là tên + mã cơ sở như trước.
    const labelClose = src.indexOf('</label>', src.indexOf('app-org-auth-check-'));
    const badge = src.indexOf("{org.checked ? 'Đã ủy quyền'");
    expect(labelClose).toBeGreaterThan(-1);
    expect(badge).toBeGreaterThan(labelClose);
  });

  it('thanh hành động thành thẻ, lưu ý vạch trái, giữ nguyên nút và khóa disabled', () => {
    expect(src).toContain('rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3');
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-primary)] pl-3');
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
    // Token ocean trong globals.css: deep #073b5c, header #0a4d73,
    // primary #0a5c8c, tint #edf5fa, bg #f4f9fc, muted #476274.
    expect(contrast('073b5c', 'edf5fa')).toBeGreaterThanOrEqual(4.5); // số đếm, tên cơ sở
    expect(contrast('0a4d73', 'edf5fa')).toBeGreaterThanOrEqual(4.5); // chip mã, huy hiệu
    expect(contrast('ffffff', '0a5c8c')).toBeGreaterThanOrEqual(4.5); // huy hiệu đã ủy quyền, đầu gradient
    expect(contrast('ffffff', '0a4d73')).toBeGreaterThanOrEqual(4.5); // cuối gradient
    expect(contrast('476274', 'ffffff')).toBeGreaterThanOrEqual(4.5); // huy hiệu chưa ủy quyền, gợi ý
    expect(contrast('991b1b', 'fef2f2')).toBeGreaterThanOrEqual(4.5); // lỗi nhóm red-800/red-50
  });

  it('đích chạm: nhãn dòng cơ sở và nút tối thiểu 44px', () => {
    expect(src).toContain('flex min-h-[44px] min-w-0 flex-1 cursor-pointer');
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(10);
  });
});
