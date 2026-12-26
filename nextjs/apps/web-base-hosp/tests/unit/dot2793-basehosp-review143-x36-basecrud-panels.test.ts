import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2793 (review143 X-36, slice4): nhãn đếm bền vững cho 4 bề
 * mặt phụ của BaseCrudClient còn sót sau dot-2759 (residual ghi
 * rõ ở đó: "BaseCrudClient (panel quyền ủy quyền thuốc qx/auth)
 * là file dùng chung nhiều slice nên để residual vòng sau").
 * Mẫu số con đo được: 5 bề mặt phụ trong BaseCrudClient —
 * emp (ủy quyền khoa dược), qx (quyền đã gán, đã có nhãn trang
 * dot-2666), dosage (cách dùng liên quan), auth (gán quyền),
 * duty (vị trí liên quan trong form nhân viên). Trước dot này
 * 4/5 bề mặt (emp/dosage/auth/duty) chỉ có "Đã chọn N" hoặc
 * câu rỗng/loading cục bộ, không "Tổng M", không phân biệt
 * đang tải bản ghi khác (panel cũ còn hiện, checkbox vẫn tích
 * được rồi bị kết quả tải mới ghi đè chọn) với rỗng thật.
 *
 * Planning: đọc matrix verify386 (X-36 PARTIAL, 433/461) +
 * docs/x-coverage-denominators.md (X-36 chưa có mẫu số con
 * riêng trong doc đó; họ nhãn đếm ở docs/data-counts-matrix.md
 * tới dot-2759) + grep pagedCountStateLabel toàn portal.
 * Review (senior tự approve, mẫu DataTables/jqGrid +
 * pagedCountStateLabel dot-2687/2747/2753/2759): một dòng đếm
 * bền vững phía trên branch loading/rỗng/danh sách từng bề
 * mặt, showPage:false (không phân trang hiển thị). Loading
 * (mở bản ghi khác/lưu+tải lại) thắng tổng cũ của panel đang
 * hiện; rỗng thật mới "Tổng 0" cạnh câu rỗng nguyên văn.
 * Checkbox emp/dosage/auth khóa khi đang tải/lưu để chọn
 * không bị reload ghi đè im lặng (X-21). Auth lọc từ khóa
 * không khớp lá nào có câu riêng như dosage (trước đây panel
 * trống trơn ngoài "Đã chọn N"). Duty có lỗi tải riêng nên
 * nhãn đủ 3 trạng thái loading/lỗi/rỗng; emp/dosage/auth lỗi
 * mở panel thì panel không mở/đóng + alert toàn cục, lỗi lưu
 * giữ danh sách cũ + alert — không bịa trạng thái lỗi riêng
 * cho nhãn đếm. Dòng đếm không aria-live (mẫu dot-2759: dòng
 * "Đã chọn N" aria-live + role=status/alert hiện hữu đã
 * announce). Không đổi payload/nghiệp vụ/câu rỗng/legend.
 * X-36 giữ PARTIAL: live-check desktop+mobile sau merge +
 * rebuild thuộc web-checker, worker không login/ghi DB.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const BASE_CRUD = 'src/components/BaseCrudClient.tsx';

const SURFACES = [
  {
    testidAttr: 'data-testid="base-crud-emp-count"',
    unit: 'khoa dược',
    loadingExpr: 'loading: empLoading,',
    totalExpr: 'total: empDepts.length,',
    branchText: 'Chưa có khoa dược hiệu lực.',
  },
  {
    testidAttr: 'data-testid="base-crud-dosage-count"',
    unit: 'cách dùng',
    loadingExpr: 'loading: dosageLoading,',
    totalExpr: 'total: dosageOptions.length,',
    branchText: 'Chưa có cách dùng hiệu lực.',
  },
  {
    testidAttr: 'data-testid="base-crud-auth-count"',
    unit: 'quyền',
    loadingExpr: 'loading: authLoading,',
    totalExpr:
      'total: authGroups.reduce((n, g) => n + g.leaves.length, 0),',
    branchText: 'Chưa có quyền ủy quyền hiệu lực.',
  },
  {
    testidAttr: 'data-testid="base-crud-duty-count"',
    unit: 'vị trí',
    loadingExpr: 'loading: !dutyLoaded && !dutyError,',
    totalExpr: 'total: dutyLoaded ? dutyOptions.length : null,',
    branchText: 'Chưa có vị trí hiệu lực.',
  },
] as const;

describe('dot-2793 review143 X-36 nhãn đếm panel phụ BaseCrudClient', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, tổng cũ không thắng', () => {
    for (const unit of ['khoa dược', 'cách dùng', 'quyền', 'vị trí']) {
      expect(
        pagedCountStateLabel({
          loading: true, error: '', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).toBe(`Đang tải — chưa xác định tổng số ${unit}`);
      expect(
        pagedCountStateLabel({
          loading: false, error: 'Lỗi 502', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).toBe(`Không tải được dữ liệu — chưa xác định tổng số ${unit}`);
      expect(
        pagedCountStateLabel({
          loading: false, error: '', total: 0, unit,
          page: 1, totalPages: 1, showPage: false,
        }),
      ).toBe(`Tổng 0 ${unit}`);
    }
  });

  for (const item of SURFACES) {
    it(`${item.testidAttr}: nhãn đếm bền vững trước branch rỗng/danh sách`, () => {
      const src = read(BASE_CRUD);
      expect(src).toContain('pagedCountStateLabel');
      expect(src).toContain(`unit: '${item.unit}'`);
      expect(src).toContain(item.loadingExpr);
      expect(src).toContain(item.totalExpr);
      expect(src).toContain(item.branchText);
      expect(occurrences(src, item.testidAttr)).toBe(1);
      const countLine =
        src.split('\n').find((l) => l.includes(item.testidAttr)) ?? '';
      expect(countLine).not.toContain('aria-live');
      expect(src.indexOf(item.testidAttr)).toBeLessThan(
        src.indexOf(item.branchText),
      );
    });
  }

  it('duty nhãn đếm cấp lỗi tải riêng, câu loading/lỗi nguyên văn', () => {
    const src = read(BASE_CRUD);
    expect(src).toContain('error: dutyError,');
    expect(src).toContain('Đang tải danh sách vị trí…');
  });

  it('checkbox emp/dosage/auth khóa khi đang tải/lưu, không bị reload ghi đè chọn', () => {
    const src = read(BASE_CRUD);
    expect(src).toContain('disabled={empLoading}');
    // dosage + auth leaf/group: ít nhất 3 chỗ khóa theo loading
    // của panel (nút Lưu đã khóa từ trước, checkbox là phần mới).
    expect(occurrences(src, 'disabled={dosageLoading}')).toBeGreaterThanOrEqual(2);
    expect(occurrences(src, 'disabled={authLoading}')).toBeGreaterThanOrEqual(2);
    expect(src).toContain('disabled={authLoading || g.leaves.length === 0}');
  });

  it('auth lọc không khớp có câu riêng, legend đã chọn nguyên văn', () => {
    const src = read(BASE_CRUD);
    expect(src).toContain('Không có quyền khớp từ khóa lọc.');
    expect(src).toContain('Đã chọn {authSelected.length} quyền.');
    expect(src).toContain('Đã chọn {empSelected.length} khoa dược.');
    expect(src).toContain('Đã chọn {dosageSelected.length} cách dùng.');
    // qx đã có nhãn trang từ dot-2666, giữ nguyên (bề mặt thứ 5/5).
    expect(src).toContain('quyền trên trang này');
  });

  it('docs denominator + data-counts ghi dot-2793, X-36 giữ PARTIAL', () => {
    const denom = read('docs/x-coverage-denominators.md');
    expect(denom).toContain('dot-2793');
    expect(denom).toContain('5/5');
    const counts = read('docs/data-counts-matrix.md');
    expect(counts).toContain(
      '## Cập nhật dot-2793 (review143, X-36 nhãn đếm panel phụ BaseCrudClient)',
    );
    expect(counts).toContain(
      'dot2793-basehosp-review143-x36-basecrud-panels.test.ts',
    );
  });
});
