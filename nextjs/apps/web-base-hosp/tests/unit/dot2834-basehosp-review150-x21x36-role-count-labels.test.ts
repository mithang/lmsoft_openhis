import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2834 (review150 slice4, X-21/X-36 labels vai-tro): driver
 * web-checker r148 + r149 đều ghi labels2759 vai-tro pass=False
 * counts={} 2 viewport. Ảnh r149 cho thấy driver đã mở đúng
 * "Sửa vai trò" nhưng dừng ở bước 1 "Thông tin vai trò" (nút
 * "Bước tiếp theo" hiện, enabled) nên không lấy được
 * role-tree-count.
 *
 * Planning (kiểm code thật tại base b6ebf34aa, không sửa driver
 * thay code): nhãn role-tree-count dot-2759 CHỈ mounted trong
 * branch bước 2, sau chuỗi formLoading/formError/step1 — tức
 * không bền vững suốt form: mở form (bước 1), đang tải bản ghi
 * (formLoading) hay lỗi tải bản ghi (formError, nút bước tiếp
 * disabled) đều không có nhãn đếm cây quyền, dù loadTree chạy
 * song song ngay từ openCreate/openEdit và trạng thái cây đã
 * biết. Nhãn lưới vai trò (aria-live dot-2644/2687) lại không
 * có data-testid như nguoi-dung-count/nhan-vien-count nên họ
 * đếm trang vai-tro không đo được ở cả 2 bề mặt.
 *
 * Review (senior UI/UX tự approve; mẫu DataTables/jqGrid status
 * text + GOV.UK/NHS + nhãn bền vững dot-2687/2753/2759/2830):
 * một dòng đếm duy nhất luôn mounted trong section form, phía
 * trên chuỗi formLoading/formError/step1/step2 (dưới chỉ báo
 * bước), cùng helper pagedCountStateLabel showPage:false và
 * cùng biểu thức loading/error/total như dot-2759 — loading/lỗi
 * "chưa xác định" thắng tổng cũ, loaded "Tổng N quyền", rỗng
 * thật "Tổng 0 quyền" cạnh câu rỗng PermissionTree nguyên văn.
 * Không aria-live (loading role=status + lỗi role=alert ở bước
 * 2 + announcer form dot-2692 đã announce, tránh đọc trùng như
 * dot-2759). Nhãn lưới gắn data-testid="vai-tro-count" giữ
 * nguyên aria-live + biểu thức pagedCountLabel. Không đổi
 * payload/nghiệp vụ/branch/câu rỗng/legend đã chọn; X-21/X-36
 * giữ PARTIAL, không tự promote (live-check web-checker sau
 * merge + rebuild, write-free, desktop + mobile).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const ROLE = 'src/app/to-chuc/vai-tro/RoleClient.tsx';

describe('dot2834 X-21/X-36 nhãn đếm vai-tro bền vững suốt form + lưới đo được', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, tổng cũ không thắng', () => {
    const base = { total: null, unit: 'quyền', page: 1, totalPages: null, showPage: false };
    expect(pagedCountStateLabel({ ...base, loading: true, error: '' })).toBe(
      'Đang tải — chưa xác định tổng số quyền',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: 'x' })).toBe(
      'Không tải được dữ liệu — chưa xác định tổng số quyền',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: '', total: 0 })).toBe(
      'Tổng 0 quyền',
    );
    expect(
      pagedCountStateLabel({ ...base, loading: false, error: '', total: 12 }),
    ).toBe('Tổng 12 quyền');
  });

  it('role-tree-count: 1 nhãn duy nhất, mounted trước chuỗi formLoading/formError/step1/step2', () => {
    const src = read(ROLE);
    expect(occurrences(src, 'data-testid="role-tree-count"')).toBe(1);
    const countAt = src.indexOf('data-testid="role-tree-count"');
    // Bền vững suốt form: đứng trước mọi branch của form, không
    // còn chỉ trong branch bước 2 như base (driver r148/r149
    // dừng ở bước 1 nên counts={}).
    expect(countAt).toBeGreaterThan(src.indexOf('id="role-form-panel"'));
    expect(countAt).toBeLessThan(src.indexOf('form.formLoading ? ('));
    expect(countAt).toBeLessThan(src.indexOf('Đang tải thông tin vai trò…'));
    expect(countAt).toBeLessThan(src.indexOf('id="role-name"'));
    expect(countAt).toBeLessThan(src.indexOf('Đang tải cây quyền…'));
    const countLine =
      src.split('\n').find((l) => l.includes('data-testid="role-tree-count"')) ?? '';
    expect(countLine).not.toContain('aria-live');
  });

  it('role-tree-count giữ nguyên biểu thức 3 trạng thái dot-2759', () => {
    const src = read(ROLE);
    expect(src).toContain("loading: form.tree.status === 'loading',");
    expect(src).toContain(
      "error: form.tree.status === 'error' ? form.tree.message : '',",
    );
    expect(src).toContain(
      "total: form.tree.status === 'loaded' ? form.tree.nodes.length : null,",
    );
    expect(src).toContain("unit: 'quyền',");
    expect(src).toContain('showPage: false,');
    // Câu branch/rỗng + legend đã chọn nguyên văn giữ nguyên.
    expect(src).toContain('Đang tải cây quyền…');
    expect(src).toContain('Tải lại cây quyền');
    const tree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
    expect(tree).toContain(
      'Tổ chức hiện tại chưa có menu hiệu lực nào để gán quyền.',
    );
    expect(tree).toContain('Đã chọn {checked.length}/{nodes.length} quyền.');
  });

  it('vai-tro-count: nhãn lưới đo được, giữ aria-live + biểu thức đếm phân trang', () => {
    const src = read(ROLE);
    expect(occurrences(src, 'data-testid="vai-tro-count"')).toBe(1);
    const line =
      src.split('\n').find((l) => l.includes('data-testid="vai-tro-count"')) ?? '';
    expect(line).toContain('aria-live="polite"');
    expect(src).toContain(
      "pagedCountLabel(total, 'vai trò', page, total === null ? null : totalPages, ', ')",
    );
    // Nhãn lưới ở bề mặt danh sách (sau panel lưới), tách khỏi
    // nhãn cây quyền trong form — không trùng testid.
    expect(src.indexOf('data-testid="vai-tro-count"')).toBeGreaterThan(
      src.indexOf('id="role-grid-panel"'),
    );
  });

  it('docs data-counts-matrix ghi cập nhật dot-2834, X-21/X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2834 (review150 slice4, X-21/X-36 nhãn đếm vai-tro bền vững)',
    );
    expect(docs).toContain(
      'dot2834-basehosp-review150-x21x36-role-count-labels.test.ts',
    );
  });
});
