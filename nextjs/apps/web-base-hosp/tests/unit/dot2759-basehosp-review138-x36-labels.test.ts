import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2759 (review138 X-36, slice3): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho bề mặt phân quyền/authorization còn
 * sót sau dot-2753 (PermissionTreeClient/RoleUsersPanel/
 * ApplicationOrganizeAuth): cây quyền bước 2 của form vai trò
 * (RoleClient), danh sách menu chọn + panel ủy quyền cơ sở của
 * nút chức năng (ModuleButtonClient).
 *
 * Planning (rà grep pagedCountStateLabel toàn portal, loại họ đã
 * làm tới dot-2753): RoleClient mới có nhãn đếm cho lưới vai trò
 * (dot-2687), bước 2 "Quyền chức năng" chỉ có dòng role=status
 * khi tải cây, hộp role=alert khi lỗi, legend "Đã chọn N/M
 * quyền" chỉ trong branch cây có dữ liệu (PermissionTree) và câu
 * rỗng "chưa có menu hiệu lực" không "Tổng 0". ModuleButtonClient
 * mới có nhãn đếm cho lưới nút (dot-2730): danh sách menu chỉ
 * phân biệt trạng thái bằng prompt select dot-2663 + hộp lỗi
 * moduleError, panel ủy quyền cơ sở chỉ có role=status khi tải,
 * role=alert khi lỗi, legend "Đã chọn N/M cơ sở" chỉ trong
 * branch loaded và câu rỗng không "Tổng 0". BaseCrudClient
 * (panel quyền ủy quyền thuốc qx/auth) là file dùng chung nhiều
 * slice nên để residual vòng sau, giữ disjoint.
 *
 * Review (senior UI/UX tự approve): một dòng đếm bền vững phía
 * trên branch loading/lỗi/rỗng/danh sách của từng bề mặt, helper
 * dùng chung pagedCountStateLabel showPage:false (không phân
 * trang hiển thị, không bịa đoạn trang). Loading -> "Đang tải —
 * chưa xác định…", lỗi -> "Không tải được dữ liệu — chưa xác
 * định…" (thắng total cũ), thành công "Tổng N …" (rỗng thật
 * Tổng 0 cạnh câu rỗng/prompt nguyên văn), panel ủy quyền idle
 * ghi rõ chưa xác định. Danh sách menu: modules null + chưa lỗi
 * là đang tải (kể cả thử lại sau lỗi, moduleError đã xóa), lỗi
 * suy từ moduleError, loaded dùng modules.length. Dòng đếm
 * không aria-live: loading role=status + lỗi role=alert +
 * announcer/legend hiện hữu đã announce, tránh đọc trùng (mẫu
 * dot-2730/2747/2753). Không đổi payload/nghiệp vụ/câu
 * rỗng/branch/legend đã chọn/prompt select; X-36 giữ PARTIAL,
 * không tự promote (live-check residual web-checker sau merge +
 * rebuild, write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const ROLE = 'src/app/to-chuc/vai-tro/RoleClient.tsx';
const MODULE_BUTTON = 'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx';

const SURFACES = [
  {
    rel: ROLE,
    testidAttr: 'data-testid="role-tree-count"',
    unit: 'quyền',
    loadingExpr: "loading: form.tree.status === 'loading',",
    errorExpr:
      "error: form.tree.status === 'error' ? form.tree.message : '',",
    totalExpr:
      "total: form.tree.status === 'loaded' ? form.tree.nodes.length : null,",
    branchText: 'Đang tải cây quyền…',
    errorText:
      'Không tải được cây quyền. Chưa lưu được để tránh xóa quyền hiện tại.',
  },
  {
    rel: MODULE_BUTTON,
    testidAttr: 'data-testid="module-button-modules-count"',
    unit: 'menu',
    loadingExpr: 'loading: modules === null && !moduleError,',
    errorExpr: 'error: moduleError,',
    totalExpr: 'total: modules === null ? null : modules.length,',
    branchText: 'Chưa có menu nào.',
    errorText: 'Chưa xác định được danh sách menu có rỗng hay không.',
  },
  {
    rel: MODULE_BUTTON,
    testidAttr: 'data-testid="module-button-auth-orgs-count"',
    unit: 'cơ sở',
    loadingExpr: "loading: orgs.kind === 'loading',",
    errorExpr: "error: orgs.kind === 'error' ? orgs.message : '',",
    totalExpr:
      "total: orgs.kind === 'loaded' ? orgs.options.length : null,",
    branchText: 'Đang tải danh sách cơ sở…',
    errorText: 'Chưa có cơ sở cấp trên hiệu lực nào để ủy quyền',
  },
] as const;

describe('dot-2759 review138 X-36 nhãn đếm authorization residual 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const unit of ['quyền', 'menu', 'cơ sở']) {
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
    it(`${item.testidAttr}: nhãn đếm bền vững trước branch loading/rỗng`, () => {
      const src = read(item.rel);
      expect(src).toContain('pagedCountStateLabel');
      expect(src).toContain(`unit: '${item.unit}'`);
      expect(src).toContain(item.loadingExpr);
      expect(src).toContain(item.errorExpr);
      expect(src).toContain(item.totalExpr);
      // Câu branch/rỗng + hộp lỗi nguyên văn giữ nguyên.
      expect(src).toContain(item.branchText);
      expect(src).toContain(item.errorText);
      expect(occurrences(src, item.testidAttr)).toBe(1);
      const countLine =
        src.split('\n').find((l) => l.includes(item.testidAttr)) ?? '';
      expect(countLine).not.toContain('aria-live');
      const countAt = src.indexOf(item.testidAttr);
      expect(countAt).toBeLessThan(src.indexOf(item.branchText));
    });
  }

  it('idle panel ủy quyền ghi rõ chưa xác định, legend đã chọn + câu rỗng cây nguyên văn', () => {
    const moduleButton = read(MODULE_BUTTON);
    expect(moduleButton).toContain(
      'Chưa xác định tổng số cơ sở được ủy quyền',
    );
    expect(moduleButton).toContain(
      'Đã chọn {selectedOrgs.length}/{orgs.options.length} cơ sở.',
    );
    // Cây quyền rỗng thật giữ câu rỗng + legend nguyên văn ở
    // PermissionTree (Tổng 0 của nhãn đếm đứng cạnh, không thay).
    const tree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
    expect(tree).toContain(
      'Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.',
    );
    expect(tree).toContain('Đã chọn {checked.length}/{nodes.length} quyền.');
  });

  it('docs data-counts-matrix ghi cập nhật dot-2759, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2759 (review138, X-36 nhãn đếm authorization residual)',
    );
    expect(docs).toContain('dot2759-basehosp-review138-x36-labels.test.ts');
  });
});
