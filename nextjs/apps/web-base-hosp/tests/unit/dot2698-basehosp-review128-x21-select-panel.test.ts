import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2698 (review128 X-21, slice2): họ component chưa disclosure
 * còn sót sau Antibiotic/Role dot-2692 (tránh Antibiotic/Role/
 * BaseCrud/UserSelector đã làm, không Shell.tsx) — chọn đối tượng
 * bằng select native / treeitem rồi panel đích nạp bên dưới
 * (master-detail) nhưng control thiếu aria-controls tới panel,
 * panel thiếu id/landmark gắn tiêu đề, và không live region báo
 * panel đã nạp cho đối tượng nào (WCAG 4.1.2/4.1.3; focus giữ tại
 * control nên screen reader không biết nội dung dưới đã đổi).
 * 8 component: ApplicationOrganizeAuth (ứng dụng → danh sách cơ
 * sở), PermissionTreeClient (vai trò → cây quyền; không đụng
 * PermissionTree.tsx của họ Role), DeptWardClient (khoa → khu
 * bệnh), UserRelationsClient (người dùng → 3 panel liên kết),
 * StaffRelationsClient (nhân viên → chữ ký + 3 panel liên kết),
 * ProjectMxClient (dự án gốc → select dự án → chi tiết gói),
 * ItemsDataByType (treeitem loại → danh mục BaseCrud bên dưới;
 * không sửa BaseCrudClient), OrganizeLookup (cơ sở → trạng thái
 * đã chọn + cây cơ sở).
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG (aria-controls IDREF tới
 * vùng được điều khiển; chọn trong select/tree không cướp focus
 * sang panel — giữ focus tại control, báo qua status announcer)
 * + GOV.UK/NHS status announcer; tiền lệ trong portal:
 * ProductUnit/Agri select aria-controls dot-2658, master-detail
 * Consult/Antibiotic dot-2661, panel disclosure dot-2664/2667/
 * 2692. Senior UI/UX tự approve: aria-controls chỉ khai khi
 * panel đích đang mounted (IDREF không treo, mẫu dot-2655);
 * announcer sr-only role="status" thường trực (không unmount
 * theo trạng thái) báo ngắn đối tượng + panel hiện bên dưới,
 * không đọc atomic cả panel, không kèm số đếm thay đổi theo
 * thao tác tích (tránh đọc lại mỗi lần tích); panel thành
 * section landmark aria-labelledby/aria-label định danh đối
 * tượng. Không đổi nhãn/flow/nghiệp vụ/API/payload, không
 * chuyển focus. Residual: PermissionTree nút mở nhánh thiếu
 * aria-controls (họ Role, ngoài slice), Shell aside (parent),
 * registry live docs/x21-live-coverage.md vẫn 0/136 — sửa tĩnh
 * không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const auth = () => read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
const perm = () => read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
const deptWard = () => read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
const userRel = () => read('src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx');
const staffRel = () => read('src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx');
const projectMx = () => read('src/app/to-chuc/du-an/ProjectMxClient.tsx');
const items = () => read('src/components/ItemsDataByType.tsx');
const orgLookup = () => read('src/app/to-chuc/OrganizeLookup.tsx');

describe('dot-2698 X-21 select/tree → panel disclosure', () => {
  it('ApplicationOrganizeAuth: select aria-controls có điều kiện + announcer + section labelledby', () => {
    const src = auth();
    expect(src).toContain('aria-labelledby="auth-org-heading"');
    expect(src).toContain('<h2 id="auth-org-heading"');
    expect(src).toContain("? 'auth-org-list'");
    expect(src).not.toContain('aria-controls="auth-org-list"');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã nạp danh sách ${orgs.length} cơ sở cho ứng dụng');
    expect(src).toContain('chưa có cơ sở nào đang hoạt động.');
  });

  it('PermissionTreeClient: select aria-controls panel cây quyền + announcer vai trò', () => {
    const src = perm();
    expect(src).toContain(
      "aria-controls={loadState.status === 'loaded' ? 'permission-tree-panel' : undefined}",
    );
    expect(src).not.toContain('aria-controls="permission-tree-panel"');
    expect(src).toContain('<section');
    expect(src).toContain('id="permission-tree-panel"');
    expect(src).toContain('aria-label={`Cây quyền của vai trò');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã nạp cây quyền cho vai trò');
  });

  it('DeptWardClient: select aria-controls panel khu bệnh (cả rỗng) + announcer khoa', () => {
    const src = deptWard();
    expect(src).toContain(
      "aria-controls={ward.kind === 'loaded' ? 'dept-ward-panel' : undefined}",
    );
    expect(src).not.toContain('aria-controls="dept-ward-panel"');
    // panel đích mounted ở cả hai nhánh loaded: rỗng và fieldset.
    expect(src.match(/id="dept-ward-panel"/g)).toHaveLength(2);
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('khu bệnh cho khoa');
    expect(src).toContain('không có khu bệnh hiệu lực nào để liên kết.');
  });

  it('UserRelationsClient: select aria-controls 3 panel + announcer + section labelledby', () => {
    const src = userRel();
    expect(src).toContain(
      "aria-controls={user ? 'user-relations-panels' : undefined}",
    );
    expect(src).not.toContain('aria-controls="user-relations-panels"');
    expect(src).toContain('<div id="user-relations-panels">');
    expect(src).toContain('<section');
    expect(src).toContain('aria-labelledby={headingId}');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã chọn người dùng');
    expect(src).toContain('nhân viên, nhà thuốc và vai trò liên kết hiện bên dưới.');
  });

  it('StaffRelationsClient: select aria-controls panel nhân viên + announcer + section labelledby', () => {
    const src = staffRel();
    expect(src).toContain(
      "aria-controls={staff ? 'staff-relations-panels' : undefined}",
    );
    expect(src).not.toContain('aria-controls="staff-relations-panels"');
    expect(src).toContain('<div id="staff-relations-panels">');
    expect(src).toContain('<section');
    expect(src).toContain('aria-labelledby={headingId}');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã chọn nhân viên');
    expect(src).toContain('chữ ký, vị trí, khu bệnh và phòng khám liên kết hiện bên dưới.');
  });

  it('ProjectMxClient: 2 select có id, controls chuỗi lọc → chi tiết + announcer gói', () => {
    const src = projectMx();
    expect(src).toContain('id="project-mx-root-select"');
    expect(src).toContain('id="project-mx-select"');
    // select dự án luôn mounted cùng nhánh với select gốc: khai thẳng.
    expect(src).toContain('aria-controls="project-mx-select"');
    expect(src).toContain(
      "aria-controls={data && !loading ? 'project-mx-panel' : undefined}",
    );
    expect(src).not.toContain('aria-controls="project-mx-panel"');
    expect(src).toContain('id="project-mx-panel"');
    expect(src).toContain('aria-label={`Chi tiết gói mẫu');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã nạp chi tiết gói mẫu');
  });

  it('ItemsDataByType: treeitem aria-controls panel danh mục + announcer + section labelledby', () => {
    const src = items();
    expect(src).toContain('aria-labelledby="items-type-heading"');
    expect(src).toContain('<h2 id="items-type-heading"');
    expect(src).toContain(
      "aria-controls={node.id === selectedId ? 'items-data-panel' : undefined}",
    );
    expect(src).not.toContain('aria-controls="items-data-panel"');
    expect(src).toContain('id="items-data-panel"');
    expect(src).toContain('aria-label={`Danh mục thuộc loại');
    expect(src).toContain('className="sr-only" role="status"');
    expect(src).toContain('Đã chọn loại từ điển');
    expect(src).toContain('danh mục thuộc loại này hiện bên dưới.');
  });

  it('OrganizeLookup: select aria-controls trạng thái đã chọn + cây, section labelledby', () => {
    const src = orgLookup();
    expect(src).toContain('aria-labelledby="org-lookup-heading"');
    expect(src).toContain('<h2 id="org-lookup-heading"');
    expect(src).toContain("'org-selected-status org-tree-list'");
    expect(src).toContain("'org-tree-list'");
    expect(src).toContain('id="org-selected-status"');
    expect(src).toContain('id="org-tree-list"');
  });
});
