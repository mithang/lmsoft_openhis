import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2660 (review121 X-36 nhãn đếm/rỗng/total còn lại, slice1):
 * nối dot-2644 (Tổng null khi lỗi), dot-2645/2648/2651/2654
 * (kẹp trang + nhãn stale), dot-2657 (Combination BHYT +
 * Antibiotic rỗng giả).
 *
 * Audit còn lại tại base 5be2f48c8 — họ panel "chọn ứng dụng/
 * vai trò (rows=500) rồi ủy quyền/phân quyền" còn 2 defect:
 * 1) ApplicationOrganizeAuth: appsTotal khởi tạo 0 nên chưa
 *    tải/lỗi tải danh sách ứng dụng bị trình như tổng 0 đã xác
 *    định — select rỗng + prompt "Vui lòng chọn một bản ghi"
 *    như thể có bản ghi để chọn; lỗi tải danh sách cơ sở đặt
 *    orgs=[] nên nhánh rỗng hiện "Chưa có cơ sở nào đang hoạt
 *    động." cạnh banner lỗi như rỗng đã xác nhận. Nay
 *    appsTotal là `number | null` (null = chưa xác định: đầu/
 *    lỗi chưa từng tải được), prompt phân biệt chưa xác định/
 *    rỗng thật/có dữ liệu, nhánh cơ sở rỗng chỉ khẳng định khi
 *    loadedAppId khớp ứng dụng đang chọn (đã tải thành công),
 *    còn lại ghi chưa xác định được có rỗng hay không.
 * 2) PermissionTreeClient: rolesTotal khởi tạo 0, lỗi tải vai
 *    trò (hoặc vai trò rỗng thật) đều hiện prompt "Vui lòng
 *    chọn một bản ghi" với select trống. Nay rolesTotal
 *    `number | null` cùng mẫu, prompt phân biệt 3 trạng thái;
 *    nhãn cắt "hiện X/total" chỉ khi total đã xác định.
 *
 * Họ đã đúng, khóa giữ: Users/Staff rows=null + guard trước
 * nhãn Tổng, ModuleButton/RoleUsersPanel state phân biệt
 * loading/error/loaded trước rỗng, ItemsDataByType nhánh
 * error trước rỗng, ProjectMx catalog null/error trước rỗng,
 * trang chủ effectivePage kẹp + nhãn tổng trong nhánh drugs
 * tải được, 4 lưới tra cứu clampedPagedPage (dot-2654).
 *
 * Nghiên cứu app tương tự + senior tự approve: DataTables/
 * jqGrid server-side + mẫu master-data HIS — trạng thái chưa
 * biết (đang tải/lỗi) không bao giờ trình như 0/rỗng/prompt
 * chọn đã xác nhận; nhãn cắt chỉ trình khi total khớp danh
 * sách đang hiện. Giữ nguyên văn rỗng thật/prompt khi có dữ
 * liệu, không đổi payload/nghiệp vụ/org-scope, không chạm
 * a11y landmark/disclosure (slice2) hay validator FK/alias
 * (slice3); X-36 giữ PARTIAL (đối chiếu live 66 grid với
 * count DB + vendor DDL là residual web-checker/parent,
 * nhóm 3/4 chờ user ký).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2660 review121 X-36 total null/rỗng giả panel ủy quyền', () => {
  it('ApplicationOrganizeAuth: appsTotal null chưa xác định, cơ sở rỗng chỉ khi đã tải khớp', () => {
    const src = read('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
    // null = chưa xác định (đầu/lỗi chưa từng tải được), khác 0 thật.
    expect(src).toContain('useState<number | null>(null)');
    expect(src).not.toContain('setAppsTotal] = useState(0)');
    // Nhãn cắt chỉ khi total đã xác định và vượt danh sách hiện.
    expect(src).toContain('appsTotal !== null && appsTotal > apps.length');
    // Prompt phân biệt chưa xác định / rỗng thật / có dữ liệu.
    expect(src).toContain('Chưa xác định được danh sách ứng dụng có rỗng hay không.');
    expect(src).toContain('Chưa có ứng dụng nào.');
    // Cơ sở: rỗng chỉ khẳng định khi đã tải thành công cho app đang chọn.
    expect(src).toContain('loadedAppId === appId');
    expect(src).toContain('Chưa xác định được danh sách cơ sở có rỗng hay không.');
    // Rỗng thật giữ nguyên văn.
    expect(src).toContain('Chưa có cơ sở nào đang hoạt động.');
  });

  it('PermissionTreeClient: rolesTotal null chưa xác định, prompt 3 trạng thái', () => {
    const src = read('src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx');
    expect(src).toContain('useState<number | null>(null)');
    expect(src).not.toContain('setRolesTotal] = useState(0)');
    expect(src).toContain('rolesTotal !== null && rolesTotal > roles.length');
    expect(src).toContain('Chưa xác định được danh sách vai trò có rỗng hay không.');
    expect(src).toContain('Chưa có vai trò nào.');
    // Prompt chọn chỉ còn ở nhánh có vai trò để chọn.
    expect(src).toContain('Vui lòng chọn một bản ghi');
  });

  it('họ đã đúng giữ nguyên (Users/ModuleButton/Items/ProjectMx/trang chủ)', () => {
    expect(read('src/app/to-chuc/nguoi-dung/UsersClient.tsx')).toContain('if (rows === null)');
    const moduleButton = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(moduleButton).toContain("orgs.kind === 'loaded'");
    expect(moduleButton).toContain("orgs.kind === 'error'");
    const items = read('src/components/ItemsDataByType.tsx');
    expect(items.indexOf(') : error ? (')).toBeLessThan(items.indexOf('nodes.length === 0'));
    expect(read('src/app/to-chuc/du-an/ProjectMxClient.tsx')).toContain('catalogError ? (');
    const home = read('src/app/page.tsx');
    expect(home).toContain('const effectivePage = Math.min(page, totalPages);');
    expect(home).toContain('{drugs === null ? (');
  });
});
