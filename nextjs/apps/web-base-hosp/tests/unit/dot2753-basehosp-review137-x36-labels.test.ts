import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2753 (review137 X-36, slice3): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho họ panel phân quyền chưa có
 * pagedCountStateLabel sau dot-2747 (panel liên kết):
 * PermissionTreeClient (danh sách vai trò + cây quyền),
 * RoleUsersPanel (cây người dùng của vai trò),
 * ApplicationOrganizeAuth (danh sách ứng dụng + cơ sở ủy quyền).
 *
 * Planning (rà grep pagedCountStateLabel toàn portal, loại họ đã
 * làm): các bề mặt này chỉ phân biệt trạng thái bằng prompt
 * select/câu trạng thái dot-2660, dòng role=status khi tải, hộp
 * role=alert khi lỗi và câu rỗng "Chưa có…/Không có…" — không
 * dòng đếm bền vững nào: thành công phải tự đếm option/checkbox
 * (legend "Đã chọn N/M quyền" chỉ trong branch cây có dữ liệu,
 * "Đang gán N/M người dùng" chỉ trong branch loaded có dữ liệu,
 * dòng cắt trang vai trò/ứng dụng chỉ nói khi bị cắt), rỗng
 * thật không "Tổng 0", cây quyền idle chưa chọn vai trò / cơ sở
 * idle chưa chọn ứng dụng / panel người dùng blocked vai trò hệ
 * thống im lặng về tổng. Danh sách vai trò/ứng dụng có total
 * thật (option chỉ trang đầu 500) nhưng nhãn chỉ nói khi cắt
 * trang; tải lại ứng dụng/cơ sở sau lưu giữ list+total cũ trong
 * state nên nhãn mới phải để loading thắng total cũ. Lỗi dùng
 * chung một state `error` với lỗi lưu nên không dùng thẳng làm
 * cờ lỗi đếm (lỗi lưu sẽ lật nhãn thành chưa xác định dù danh
 * sách đang hiện đúng): suy lỗi tải từ total null chưa từng tải
 * được (vai trò/ứng dụng) và loadedAppId lệch appId kèm error
 * (cơ sở); tải lại lỗi sau khi đã có dữ liệu giữ total cũ khớp
 * danh sách đang hiện (dot-2660) nên nhãn giữ Tổng cũ đó.
 *
 * Review (senior UI/UX tự approve): một dòng đếm bền vững phía
 * trên branch loading/lỗi/rỗng/danh sách của từng bề mặt, helper
 * dùng chung pagedCountStateLabel showPage:false (không phân
 * trang hiển thị, không bịa đoạn trang). Loading -> "Đang tải —
 * chưa xác định…", lỗi -> "Không tải được dữ liệu — chưa xác
 * định…" (thắng total cũ), thành công "Tổng N …" (rỗng thật
 * Tổng 0 cạnh câu rỗng nguyên văn; master vai trò/ứng dụng dùng
 * total là tổng thật, dòng cắt trang giữ nguyên), idle chưa
 * chọn vai trò/ứng dụng và blocked vai trò hệ thống ghi rõ chưa
 * xác định, không rỗng giả. Dòng đếm không aria-live: loading
 * role=status + lỗi role=alert + announcer hiện hữu đã announce,
 * tránh đọc trùng (mẫu dot-2730/2735/2741/2747). Không đổi
 * payload/nghiệp vụ/câu rỗng/branch/legend đã chọn/đang gán;
 * X-36 giữ PARTIAL, không tự promote (live-check residual
 * web-checker sau merge + rebuild, write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const PERM = 'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx';
const ROLE_USERS = 'src/app/to-chuc/vai-tro/RoleUsersPanel.tsx';
const APP_AUTH = 'src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx';

const SURFACES = [
  {
    rel: PERM,
    testidAttr: 'data-testid="permission-roles-count"',
    unit: 'vai trò',
    loadingExpr: 'loading: loadingRoles,',
    errorExpr:
      "error: !loadingRoles && rolesTotal === null ? 'Không tải được danh sách vai trò' : '',",
    totalExpr: 'total: rolesTotal',
    emptyText: "'Chưa có vai trò nào.'",
    errorText: 'Không tải được danh sách vai trò. Vui lòng thử lại.',
  },
  {
    rel: PERM,
    testidAttr: 'data-testid="permission-tree-count"',
    unit: 'quyền',
    loadingExpr:
      "loading: loadState.status === 'loading' || (loadState.status === 'idle' && !!roleId),",
    errorExpr:
      "error: loadState.status === 'error' ? loadState.message : '',",
    totalExpr:
      "total: loadState.status === 'loaded' ? loadState.nodes.length : null",
    emptyText: 'Đang tải cây quyền…',
    errorText: 'Không tải được cây quyền của vai trò.',
  },
  {
    rel: ROLE_USERS,
    testidAttr: 'data-testid="role-users-count"',
    unit: 'người dùng trong cây chọn',
    loadingExpr: "loading: state.kind === 'loading',",
    errorExpr: "error: state.kind === 'error' ? state.message : '',",
    totalExpr: "total: state.kind === 'loaded' ? state.options.length : null",
    emptyText: 'Không có người dùng nào trong cây chọn của cơ sở hiện tại',
    errorText: 'Không tải được cây người dùng',
  },
  {
    rel: APP_AUTH,
    testidAttr: 'data-testid="auth-apps-count"',
    unit: 'ứng dụng',
    loadingExpr: 'loading: loadingApps,',
    errorExpr:
      "error: !loadingApps && appsTotal === null ? 'Không tải được danh sách ứng dụng' : '',",
    totalExpr: 'total: appsTotal',
    emptyText: "'Chưa có ứng dụng nào.'",
    errorText: 'Không tải được danh sách ứng dụng. Vui lòng thử lại.',
  },
  {
    rel: APP_AUTH,
    testidAttr: 'data-testid="auth-orgs-count"',
    unit: 'cơ sở',
    loadingExpr:
      'loading: loadingOrgs || (!!appId && loadedAppId !== appId && !error),',
    errorExpr:
      "error: !!appId && !loadingOrgs && loadedAppId !== appId ? error : '',",
    totalExpr:
      'total: loadedAppId === appId && appId ? orgs.length : null',
    emptyText: "'Chưa có cơ sở nào đang hoạt động.'",
    errorText: 'Không tải được danh sách cơ sở ủy quyền. Vui lòng thử lại.',
  },
] as const;

describe('dot-2753 review137 X-36 nhãn đếm panel phân quyền 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const unit of [
      'vai trò',
      'quyền',
      'người dùng trong cây chọn',
      'ứng dụng',
      'cơ sở',
    ]) {
      const loading = pagedCountStateLabel({
        loading: true, error: '', total: null, unit,
        page: 1, totalPages: null, showPage: false,
      });
      const failed = pagedCountStateLabel({
        loading: false, error: 'Lỗi 502', total: null, unit,
        page: 1, totalPages: null, showPage: false,
      });
      const empty = pagedCountStateLabel({
        loading: false, error: '', total: 0, unit,
        page: 1, totalPages: 1, showPage: false,
      });
      expect(loading).toBe(`Đang tải — chưa xác định tổng số ${unit}`);
      expect(failed).toBe(
        `Không tải được dữ liệu — chưa xác định tổng số ${unit}`,
      );
      expect(empty).toBe(`Tổng 0 ${unit}`);
      expect(new Set([loading, failed, empty]).size).toBe(3);
      // Tải lại sau lưu giữ list+total cũ: loading/lỗi thắng total cũ.
      for (const state of [
        { loading: false, error: 'x' },
        { loading: true, error: 'x' },
        { loading: true, error: '' },
      ]) {
        expect(
          pagedCountStateLabel({
            ...state, total: 12, unit,
            page: 1, totalPages: null, showPage: false,
          }),
        ).not.toContain('Tổng 12');
      }
    }
  });

  for (const item of SURFACES) {
    it(`${item.testidAttr}: nhãn đếm bền vững trước branch lỗi/rỗng`, () => {
      const src = read(item.rel);
      expect(src).toContain('pagedCountStateLabel');
      expect(src).toContain(`unit: '${item.unit}'`);
      expect(src).toContain(item.loadingExpr);
      expect(src).toContain(item.errorExpr);
      expect(src).toContain(item.totalExpr);
      // Câu rỗng thật + hộp lỗi nguyên văn giữ nguyên.
      expect(src).toContain(item.emptyText);
      expect(src).toContain(item.errorText);
      expect(occurrences(src, item.testidAttr)).toBe(1);
      const countLine =
        src.split('\n').find((l) => l.includes(item.testidAttr)) ?? '';
      expect(countLine).not.toContain('aria-live');
      const countAt = src.indexOf(item.testidAttr);
      expect(countAt).toBeLessThan(src.indexOf(item.emptyText));
    });
  }

  it('idle/blocked ghi rõ chưa xác định, legend đã chọn/đang gán + dòng cắt trang nguyên văn', () => {
    const perm = read(PERM);
    expect(perm).toContain(
      'Chưa chọn vai trò — chưa xác định tổng số quyền',
    );
    expect(perm).toContain(
      'Danh sách vai trò đang hiện {roles.length}/{rolesTotal} mục đầu',
    );
    const roleUsers = read(ROLE_USERS);
    expect(roleUsers).toContain(
      'Chưa xác định tổng số người dùng trong cây chọn',
    );
    expect(roleUsers).toContain(
      'Đang gán {assigned.length}/{state.options.length} người dùng',
    );
    const appAuth = read(APP_AUTH);
    expect(appAuth).toContain(
      'Chưa chọn ứng dụng — chưa xác định tổng số cơ sở',
    );
    expect(appAuth).toContain(
      'Danh sách ứng dụng đang hiện {apps.length}/{appsTotal} mục đầu',
    );
    // Cây quyền rỗng thật giữ câu rỗng nguyên văn ở PermissionTree.
    const tree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
    expect(tree).toContain(
      'Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.',
    );
    expect(tree).toContain('Đã chọn {checked.length}/{nodes.length} quyền.');
  });

  it('docs data-counts-matrix ghi cập nhật dot-2753, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2753 (review137, X-36 nhãn đếm panel phân quyền)',
    );
    expect(docs).toContain('dot2753-basehosp-review137-x36-labels.test.ts');
  });
});
