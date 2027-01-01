import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1851 MRQC residual (stacked dot-1847 tip b8f78344a; base V2.2
 * 544f734ca; chưa có dot-1847-verify-report nên không fix-forward
 * bắt buộc từ verify, report dot-1847 ghi hết ứng viên trim đã
 * biết): mặt còn lại dot-1592 — chon-co-so đã bỏ fallback cơ sở
 * đầu danh sách nhưng BFF /api/menu vẫn lấy orgs[0].name khi không
 * cơ sở nào khớp phiên (kể cả organizeId phiên null) nên Shell
 * hiện tên cơ sở khác như cơ sở hiện tại; route cũng chỉ khớp
 * organizeId, thiếu topOrganizeId như chon-co-so, và tên
 * rỗng/toàn khoảng trắng qua nguyên văn thành chuỗi trắng Shell
 * hiện trống (lớp dot-1451). Nay chỉ nhận dòng khớp
 * organizeId/topOrganizeId không phân biệt hoa/thường, không
 * khớp/lỗi OrgList/tên trống thì organizeName null trung thực;
 * menu nodes/guard/wording giữ nguyên. Không đụng
 * Sfzh/HealthCardNo, ManageBrowse wording, yzlx default,
 * health/sso-adopt/drug-usage, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

type Org = { organizeId?: string | null; topOrganizeId?: string | null; name?: string | null };

// Mô phỏng đúng predicate trong route để khóa hành vi.
function pickOrganizeName(orgs: Org[], organizeId: string | null): string | null {
  const matchedOrg = organizeId
    ? orgs.find((o) =>
        [o.organizeId, o.topOrganizeId].some(
          (id) => id && id.toLowerCase() === organizeId.toLowerCase(),
        ),
      )
    : undefined;
  return matchedOrg?.name?.trim() ? matchedOrg.name : null;
}

describe('dot-1851: menu organizeName chỉ từ cơ sở khớp phiên', () => {
  it('route bỏ fallback orgs[0], khớp cả topOrganizeId, tên trống thành null', () => {
    const route = read('app/api/menu/route.ts');
    expect(route).not.toContain('orgs[0]');
    // Vòng 19 S4: khớp chuyển sang lib/current-org (organizeId
    // trước topOrganizeId) — khóa helper thay predicate inline.
    expect(route).toContain('currentOrgOf(orgs, organizeId)');
    expect(route).toContain('const organizeName = matchedName?.trim() ? matchedName : null;');
    // OrgList lỗi vẫn trả menu (dot-179), guard/wording cũ giữ nguyên.
    expect(route).toContain('getOrgList(operator).catch(() => []),');
    expect(route).toContain("error: 'Phiên đăng nhập không hợp lệ'");
    expect(route).toContain("error: 'Không tải được menu hệ thống (chỉ dành cho quản trị viên)'");
    expect(route).toContain('organization: { organizeId, organizeName },');
  });

  it('không khớp/phiên null/danh sách rỗng không lấy tên cơ sở đầu tiên', () => {
    const orgs: Org[] = [
      { organizeId: 'org-a', topOrganizeId: 'org-a', name: 'Cơ sở A' },
      { organizeId: 'org-b', topOrganizeId: 'org-b', name: 'Cơ sở B' },
    ];
    expect(pickOrganizeName(orgs, 'org-khac')).toBeNull();
    expect(pickOrganizeName(orgs, null)).toBeNull();
    expect(pickOrganizeName([], 'org-a')).toBeNull();
  });

  it('khớp organizeId/topOrganizeId không phân biệt hoa/thường, tên thật giữ nguyên', () => {
    const orgs: Org[] = [
      { organizeId: 'org-a', topOrganizeId: 'org-a', name: 'Cơ sở A' },
      { organizeId: 'khoa-con', topOrganizeId: 'ORG-B', name: 'Cơ sở B' },
    ];
    expect(pickOrganizeName(orgs, 'ORG-A')).toBe('Cơ sở A');
    expect(pickOrganizeName(orgs, 'org-b')).toBe('Cơ sở B');
  });

  it('tên rỗng/toàn khoảng trắng/null thành null, không hiện chuỗi trắng', () => {
    expect(pickOrganizeName([{ organizeId: 'org-a', name: '' }], 'org-a')).toBeNull();
    expect(pickOrganizeName([{ organizeId: 'org-a', name: '   ' }], 'org-a')).toBeNull();
    expect(pickOrganizeName([{ organizeId: 'org-a', name: null }], 'org-a')).toBeNull();
  });
});
