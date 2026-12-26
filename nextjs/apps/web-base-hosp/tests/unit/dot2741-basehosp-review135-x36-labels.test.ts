import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2741 (review135 X-36, slice3): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho họ cây/panel chưa có
 * pagedCountStateLabel sau dot-2735 (ProductUnit/Agri/WardHead
 * select): cây báo cáo ReportClient + ConsultClient (khoa,
 * phòng khám theo khoa, chuyên gia trong panel tạo phòng khám
 * chuyên gia).
 *
 * Planning (rà grep pagedCountStateLabel toàn portal, loại họ đã
 * làm gồm 3 panel select dot-2735): 4 bề mặt danh sách này không
 * có dòng đếm ở bất kỳ trạng thái nào — loading chỉ dòng
 * role=status, lỗi chỉ role=alert, rỗng thật chỉ câu "Không
 * có…/chưa có…" không "Tổng 0", thành công không nói tổng (cây
 * báo cáo/khoa/phòng khám phải tự đếm dòng; chuyên gia chỉ có
 * "Đã chọn N" trong branch có dữ liệu). Phòng khám idle chưa
 * chọn khoa im lặng về tổng. Tải lại khoa/phòng khám giữ rows
 * cũ trong state (branch loading che bảng) nên nhãn mới phải để
 * loading/lỗi thắng total cũ, không trình tổng của lọc/khoa
 * trước như kết quả hiện tại (fake-total residual).
 *
 * Review (senior UI/UX tự approve): một dòng đếm bền vững phía
 * trên branch loading/lỗi/rỗng/bảng của từng bề mặt, helper dùng
 * chung pagedCountStateLabel showPage:false (không phân trang,
 * không bịa đoạn trang/page-clamp giả). Loading -> "Đang tải —
 * chưa xác định…", lỗi -> "Không tải được dữ liệu — chưa xác
 * định…" (thắng total cũ), thành công "Tổng N …" (rỗng thật
 * Tổng 0 cạnh câu rỗng nguyên văn), phòng khám chưa chọn khoa
 * -> "Chưa chọn khoa — chưa xác định tổng số phòng khám". Dòng
 * đếm không aria-live: loading role=status + lỗi role=alert +
 * announcer hiện hữu đã announce, tránh đọc trùng (mẫu
 * ModuleButton dot-2730/dot-2735). Không đổi
 * payload/nghiệp vụ/câu rỗng/branch; X-36 giữ PARTIAL, không tự
 * promote (live-check residual web-checker sau merge + rebuild,
 * write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const REPORT = 'src/app/he-thong/bao-cao/ReportClient.tsx';
const CONSULT = 'src/app/he-thong/tu-van/ConsultClient.tsx';

const SURFACES = [
  {
    rel: REPORT,
    testid: 'report-count',
    unit: 'dòng cây báo cáo',
    loadingExpr: 'loading,',
    errorExpr: 'error: loadError,',
    totalExpr: 'total: rows !== null ? rows.length : null',
    emptyText: 'Không có báo cáo nào khớp điều kiện lọc.',
    loadingText: 'Đang tải cây báo cáo…',
  },
  {
    rel: CONSULT,
    testid: 'consult-dept-count',
    unit: 'khoa',
    loadingExpr: 'loading: deptLoading,',
    errorExpr: 'error: deptError,',
    totalExpr: 'total: depts !== null ? depts.length : null',
    emptyText: 'Không có khoa nào khớp từ khóa.',
    loadingText: 'Đang tải danh sách khoa…',
  },
  {
    rel: CONSULT,
    testid: 'consult-room-count',
    unit: 'phòng khám',
    loadingExpr: 'loading: roomLoading,',
    errorExpr: 'error: roomError,',
    totalExpr: 'total: rooms !== null ? rooms.length : null',
    emptyText: 'Khoa này chưa có phòng khám.',
    loadingText: 'Đang tải phòng khám…',
  },
  {
    rel: CONSULT,
    testid: 'consult-expert-count',
    unit: 'bác sĩ chuyên gia',
    loadingExpr: 'loading: experts === null && !expertError,',
    errorExpr: 'error: expertError,',
    totalExpr: 'total: experts !== null ? experts.length : null',
    emptyText: 'Khoa này chưa có bác sĩ chuyên gia',
    loadingText: 'Đang tải danh sách chuyên gia…',
  },
] as const;

describe('dot-2741 review135 X-36 nhãn đếm Report/Consult 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const { unit } of SURFACES) {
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
      // Tải lại giữ rows cũ: loading/lỗi phải thắng total cũ.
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
    it(`${item.testid}: nhãn đếm bền vững trước branch loading/rỗng`, () => {
      const src = read(item.rel);
      expect(src).toContain('pagedCountStateLabel');
      expect(src).toContain(`unit: '${item.unit}'`);
      expect(src).toContain(item.loadingExpr);
      expect(src).toContain(item.errorExpr);
      expect(src).toContain(item.totalExpr);
      // Câu rỗng thật + dòng loading nguyên văn giữ nguyên.
      expect(src).toContain(item.emptyText);
      expect(src).toContain(item.loadingText);
      expect(occurrences(src, `data-testid="${item.testid}"`)).toBe(1);
      const countLine =
        src.split('\n').find((l) => l.includes(item.testid)) ?? '';
      expect(countLine).not.toContain('aria-live');
      const countAt = src.indexOf(`data-testid="${item.testid}"`);
      expect(countAt).toBeLessThan(src.indexOf(item.loadingText));
      expect(countAt).toBeLessThan(src.indexOf(item.emptyText));
    });
  }

  it('consult-room-count: idle chưa chọn khoa ghi rõ chưa xác định, không rỗng giả', () => {
    const src = read(CONSULT);
    expect(src).toContain(
      'Chưa chọn khoa — chưa xác định tổng số phòng khám',
    );
    expect(src).toContain('Chọn một khoa để xem phòng khám của khoa.');
    // Nhãn "Đã chọn N chuyên gia" nguyên văn giữ trong branch bảng.
    expect(src).toContain('Đã chọn {picked.length} chuyên gia.');
  });

  it('docs data-counts-matrix ghi cập nhật dot-2741, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2741 (review135, X-36 nhãn đếm Report/Consult)',
    );
    expect(docs).toContain('dot2741-basehosp-review135-x36-labels.test.ts');
  });
});
