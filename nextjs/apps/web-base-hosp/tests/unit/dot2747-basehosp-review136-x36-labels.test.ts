import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2747 (review136 X-36, slice3): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho họ panel liên kết (relation) chưa có
 * pagedCountStateLabel sau dot-2741 (Report/Consult) và dot-2735
 * (3 panel select): DeptWardClient (danh sách khoa + panel khu
 * bệnh), UserRelationsClient (danh sách người dùng + 3 mục nhân
 * viên/nhà thuốc/vai trò liên quan), StaffRelationsClient (danh
 * sách cơ sở + nhân viên + 3 mục vị trí/khu bệnh/phòng khám).
 *
 * Planning (rà grep pagedCountStateLabel toàn portal, loại họ đã
 * làm): các bề mặt này chỉ phân biệt trạng thái bằng prompt
 * select (dot-2663), dòng role=status khi tải, hộp role=alert
 * khi lỗi và câu rỗng "Không có…/Chưa có…" — không dòng đếm bền
 * vững nào: thành công phải tự đếm option/checkbox (legend chỉ
 * có "đã chọn N/M" trong branch có dữ liệu), rỗng thật không
 * "Tổng 0", panel khu bệnh idle chưa chọn khoa và mục vai trò
 * blocked chưa gán nhân viên im lặng về tổng. Danh sách
 * người dùng/nhân viên có records (tổng thật, option chỉ là
 * trang đầu) nhưng nhãn hiện chỉ nói khi bị cắt trang
 * (dòng cắt trang hiện x/N), loading lọc mới/lỗi/rỗng thật không nói
 * tổng. Tải lại giữ list/records cũ trong state (dot-2651) nên
 * nhãn mới phải để loading/lỗi thắng total cũ.
 *
 * Review (senior UI/UX tự approve): một dòng đếm bền vững phía
 * trên branch loading/lỗi/rỗng/danh sách của từng bề mặt, helper
 * dùng chung pagedCountStateLabel showPage:false (không phân
 * trang hiển thị, không bịa đoạn trang). Loading -> "Đang tải —
 * chưa xác định…", lỗi -> "Không tải được dữ liệu — chưa xác
 * định…" (thắng total cũ), thành công "Tổng N …" (rỗng thật
 * Tổng 0 cạnh câu rỗng nguyên văn; master người dùng/nhân viên
 * dùng records là tổng thật, dòng cắt trang giữ nguyên), idle
 * chưa chọn khoa / blocked chưa gán nhân viên ghi rõ chưa xác
 * định, không rỗng giả. Dòng đếm không aria-live: loading
 * role=status + lỗi role=alert + announcer hiện hữu đã announce,
 * tránh đọc trùng (mẫu dot-2730/2735/2741). Không đổi
 * payload/nghiệp vụ/câu rỗng/branch/legend "đã chọn"; X-36 giữ
 * PARTIAL, không tự promote (live-check residual web-checker
 * sau merge + rebuild, write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const DEPT_WARD = 'src/app/to-chuc/khoa-phong/DeptWardClient.tsx';
const USER_REL = 'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx';
const STAFF_REL = 'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx';

const SURFACES = [
  {
    rel: DEPT_WARD,
    testidAttr: 'data-testid="dept-ward-dept-count"',
    unit: 'khoa/phòng',
    loadingExpr: 'loading: depts === null && !deptError,',
    errorExpr: 'error: deptError,',
    totalExpr: 'total: depts !== null ? depts.length : null',
    emptyText: 'Tổ chức hiện tại chưa có khoa/phòng nào để liên kết khu bệnh.',
    errorText: 'Không tải được danh sách khoa',
  },
  {
    rel: DEPT_WARD,
    testidAttr: 'data-testid="dept-ward-count"',
    unit: 'khu bệnh',
    loadingExpr: "loading: ward.kind === 'loading',",
    errorExpr: "error: ward.kind === 'error' ? ward.message : '',",
    totalExpr: "total: ward.kind === 'loaded' ? ward.options.length : null",
    emptyText: 'Không có khu bệnh hiệu lực nào để liên kết với khoa này',
    errorText: 'Không tải được khu bệnh của khoa',
  },
  {
    rel: USER_REL,
    testidAttr: 'data-testid="user-relations-count"',
    unit: 'người dùng',
    loadingExpr: 'loading: listLoading,',
    errorExpr: 'error: listError,',
    totalExpr: 'total: records',
    emptyText: 'Chưa có người dùng nào.',
    errorText: 'Không tải được danh sách người dùng',
  },
  {
    rel: USER_REL,
    testidAttr: 'data-testid={`user-relation-${kind}-count`}',
    unit: null,
    loadingExpr: "loading: state.kind === 'loading',",
    errorExpr: "error: state.kind === 'error' ? state.message : '',",
    totalExpr: "total: state.kind === 'loaded' ? state.options.length : null",
    emptyText: 'Không có dữ liệu hiệu lực nào để liên kết với người dùng này',
    errorText: 'Không tải được {spec.title.toLowerCase()}',
  },
  {
    rel: STAFF_REL,
    testidAttr: 'data-testid="staff-relations-org-count"',
    unit: 'cơ sở',
    loadingExpr: 'loading: orgList === null,',
    errorExpr: 'error: orgError,',
    totalExpr: 'total: orgList !== null ? orgList.length : null',
    emptyText: 'Cơ sở của phiên đăng nhập',
    errorText: 'Không tải được danh sách cơ sở',
  },
  {
    rel: STAFF_REL,
    testidAttr: 'data-testid="staff-relations-count"',
    unit: 'nhân viên',
    loadingExpr: 'loading: listLoading,',
    errorExpr: 'error: listError,',
    totalExpr: 'total: records',
    emptyText: 'Chưa có nhân viên nào.',
    errorText: 'Không tải được danh sách nhân viên',
  },
  {
    rel: STAFF_REL,
    testidAttr: 'data-testid={`staff-relation-${kind}-count`}',
    unit: null,
    loadingExpr: "loading: state.kind === 'loading',",
    errorExpr: "error: state.kind === 'error' ? state.message : '',",
    totalExpr: "total: state.kind === 'loaded' ? state.options.length : null",
    emptyText: 'Không có dữ liệu hiệu lực nào để liên kết với nhân viên này',
    errorText: 'Không tải được {spec.title.toLowerCase()}',
  },
] as const;

describe('dot-2747 review136 X-36 nhãn đếm panel liên kết 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const unit of [
      'khoa/phòng',
      'khu bệnh',
      'người dùng',
      'nhân viên liên quan',
      'cơ sở',
      'nhân viên',
      'vị trí nhân viên',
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
      // Tải lại/lọc mới giữ list+records cũ: loading/lỗi thắng total cũ.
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
      if (item.unit) expect(src).toContain(`unit: '${item.unit}'`);
      else expect(src).toContain('unit: spec.title.toLowerCase()');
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
      expect(countAt).toBeLessThan(src.indexOf(item.errorText));
    });
  }

  it('idle/blocked ghi rõ chưa xác định, legend đã chọn nguyên văn', () => {
    const deptWard = read(DEPT_WARD);
    expect(deptWard).toContain(
      'Chưa chọn khoa — chưa xác định tổng số khu bệnh',
    );
    expect(deptWard).toContain(
      '({selected.length}/{ward.options.length} đã chọn)',
    );
    const userRel = read(USER_REL);
    expect(userRel).toContain(
      'Chưa gán nhân viên cho người dùng — chưa xác định tổng số vai trò liên quan',
    );
    expect(userRel).toContain(
      '({selected.length}/{state.options.length} đã chọn)',
    );
    // Dòng cắt trang master giữ nguyên cạnh nhãn tổng records.
    expect(userRel).toContain('Danh sách hiện {userList.length}/{records} người dùng');
    const staffRel = read(STAFF_REL);
    expect(staffRel).toContain(
      '({selected.length}/{state.options.length} đã chọn)',
    );
    expect(staffRel).toContain('Danh sách hiện {staffList.length}/{records} nhân viên');
  });

  it('docs data-counts-matrix ghi cập nhật dot-2747, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2747 (review136, X-36 nhãn đếm panel liên kết)',
    );
    expect(docs).toContain('dot2747-basehosp-review136-x36-labels.test.ts');
  });
});
