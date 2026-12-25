import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2709 (review130 X-36, slice1; respawn kế hoạch dot-2704
 * r129 slice2 BLOCKED execution-risk): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho UsersClient, StaffClient,
 * CatalogClient, trang chủ — 4 bề mặt còn lại sau dot-2687
 * (Gzyb/Role/Combination/OrganizeLookup) + dot-2694 (họ tra cứu
 * + SysDictionary).
 *
 * Planning: cả 4 nhãn đếm trước đây chỉ render ở branch đã tải
 * thành công; loading/lỗi early-return toàn màn (Users/Staff/
 * Catalog) hoặc branch lỗi SSR không có nhãn đếm (trang chủ) nên
 * aria-live unmount, người dùng không phân biệt đang chờ với đã
 * hỏng, rỗng thật không có dòng đếm bền vững phía trên bảng.
 *
 * Review (senior UI/UX tự approve): mẫu DataTables
 * processing/zeroRecords + GOV.UK/NHS status text như dot-2694 —
 * một dòng đếm aria-live="polite" duy nhất, bền vững, nằm sau
 * form tìm kiếm và phía trên branch loading/lỗi/bảng (form giữ
 * nguyên vị trí/hiện cả khi tải/lỗi để không mất ngữ cảnh lọc,
 * seq-guard sẵn có chống phản hồi cũ ghi đè). Loading ->
 * "Đang tải — chưa xác định tổng số …", lỗi -> "Không tải được
 * dữ liệu — chưa xác định …" (total cũ không thắng lỗi, không
 * tổng giả), rỗng thật mới hiện tổng 0 ở nhãn thành công nguyên
 * văn hiện hữu ("Tổng số: X / Y …" + hậu tố từ khóa/khoa/người)
 * và nguyên data-testid đếm. StaffClient không phân trang nên
 * helper thêm tùy chọn showPage:false — không bịa đoạn "trang
 * 1/—" cho lưới một trang; mặc định showPage giữ nguyên hành vi
 * mọi caller cũ. Trang chủ là SSR (không có branch loading phía
 * client): branch lỗi nhận nhãn đếm lỗi, thành công/rỗng thật
 * nhận nhãn helper phía trên bảng, nav phân trang nguyên văn.
 * Không đổi payload/nghiệp vụ/phân trang; X-36 giữ PARTIAL,
 * không tự promote (live-check là residual web-checker).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) => src.split(needle).length - 1;

const CLIENT_GRIDS = [
  {
    file: 'src/app/to-chuc/nguoi-dung/UsersClient.tsx',
    countId: 'data-testid="nguoi-dung-count"',
    errorId: 'data-testid="nguoi-dung-error"',
    loadingId: 'data-testid="nguoi-dung-loading"',
    tableId: 'data-testid="nguoi-dung-table"',
    unit: "unit: 'người dùng'",
    success: 'Tổng số: ${rows.length} / ${total} người dùng',
  },
  {
    file: 'src/app/to-chuc/nhan-vien/StaffClient.tsx',
    countId: 'data-testid="nhan-vien-count"',
    errorId: 'data-testid="nhan-vien-error"',
    loadingId: 'data-testid="nhan-vien-loading"',
    tableId: 'data-testid="nhan-vien-table"',
    unit: "unit: 'dòng chức vụ'",
    success: 'Tổng số: ${total} / ${upstreamTotal} dòng chức vụ · ${distinctPeople} người',
  },
  {
    file: 'src/components/CatalogClient.tsx',
    countId: 'data-testid={`${testId}-count`}',
    errorId: 'data-testid={`${testId}-error`}',
    loadingId: 'data-testid={`${testId}-loading`}',
    tableId: 'data-testid={`${testId}-table`}',
    unit: "unit: 'dòng'",
    success: 'Tổng số: ${filtered.length} / ${rows.length} dòng',
  },
] as const;

describe('dot-2709 review130 X-36 nhãn đếm Users/Staff/Catalog/trang chủ 3 trạng thái', () => {
  it('helper: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng lỗi', () => {
    for (const unit of ['người dùng', 'dòng', 'mục cách dùng thuốc']) {
      const loading = pagedCountStateLabel({
        loading: true, error: '', total: null, unit, page: 2, totalPages: null,
      });
      const failed = pagedCountStateLabel({
        loading: false, error: 'Lỗi 502', total: null, unit, page: 2, totalPages: null,
      });
      const empty = pagedCountStateLabel({
        loading: false, error: '', total: 0, unit, page: 1, totalPages: 1,
      });
      expect(loading).toBe(`Đang tải — chưa xác định tổng số ${unit} — trang 2/—`);
      expect(failed).toBe(`Không tải được dữ liệu — chưa xác định tổng số ${unit} — trang 2/—`);
      expect(empty).toBe(`Tổng 0 ${unit} — trang 1/1`);
      expect(new Set([loading, failed, empty]).size).toBe(3);
      expect(
        pagedCountStateLabel({
          loading: false, error: 'x', total: 48, unit, page: 2, totalPages: 3,
        }),
      ).not.toContain('Tổng 48');
      expect(
        pagedCountStateLabel({
          loading: true, error: 'x', total: 48, unit, page: 2, totalPages: 3,
        }),
      ).not.toContain('Tổng 48');
    }
  });

  it('helper showPage:false (Staff không phân trang): không bịa đoạn trang', () => {
    expect(
      pagedCountStateLabel({
        loading: true, error: '', total: null, unit: 'dòng chức vụ',
        page: 1, totalPages: null, showPage: false,
      }),
    ).toBe('Đang tải — chưa xác định tổng số dòng chức vụ');
    expect(
      pagedCountStateLabel({
        loading: false, error: 'x', total: 14, unit: 'dòng chức vụ',
        page: 1, totalPages: null, showPage: false,
      }),
    ).toBe('Không tải được dữ liệu — chưa xác định tổng số dòng chức vụ');
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 0, unit: 'dòng chức vụ',
        page: 1, totalPages: 1, showPage: false,
      }),
    ).toBe('Tổng 0 dòng chức vụ');
    // Mặc định không đổi hành vi caller cũ.
    expect(
      pagedCountStateLabel({
        loading: false, error: '', total: 0, unit: 'dòng chức vụ',
        page: 1, totalPages: 1,
      }),
    ).toBe('Tổng 0 dòng chức vụ — trang 1/1');
  });

  it('3 lưới client: một nhãn đếm aria-live bền vững trước branch lỗi/loading/bảng', () => {
    for (const g of CLIENT_GRIDS) {
      const src = read(g.file);
      expect(src, g.file).toContain('pagedCountStateLabel');
      expect(src, g.file).toContain(g.unit);
      expect(src, g.file).toContain(g.success);
      expect(src, g.file).toContain('loading: rows === null && !loadError');
      // Đúng một dòng đếm, là live region, render trước mọi branch.
      expect(occurrences(src, g.countId), g.file).toBe(1);
      const countLine = src.split('\n').find((l) => l.includes(g.countId)) ?? '';
      // parent union dot-2712: live qua announcer sr-only role=status
      // (aria-live polite ngầm) thay vì dòng đếm, tránh đọc trùng.
      expect(
        countLine.includes('aria-live="polite"') ||
          src.includes('className="sr-only" role="status"'),
        g.file,
      ).toBe(true);
      const countAt = src.indexOf(g.countId);
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.errorId));
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.loadingId));
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.tableId));
    }
    // Staff không phân trang: nhãn loading/lỗi không kèm đoạn trang.
    expect(read('src/app/to-chuc/nhan-vien/StaffClient.tsx')).toContain('showPage: false');
  });

  it('trang chủ SSR: nhãn đếm bền vững trên branch lỗi/bảng, nav nguyên văn', () => {
    const src = read('src/app/page.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(occurrences(src, 'data-testid="home-drug-usage-count"')).toBe(1);
    const countLine =
      src.split('\n').find((l) => l.includes('home-drug-usage-count')) ?? '';
    expect(countLine).toContain('aria-live="polite"');
    const countAt = src.indexOf('home-drug-usage-count');
    expect(countAt).toBeLessThan(src.indexOf('Chưa tải được cách dùng thuốc'));
    expect(countAt).toBeLessThan(src.indexOf('caption="Danh sách cách dùng thuốc"'));
    // Lỗi thắng tổng, rỗng thật Tổng 0 qua helper; nav giữ nguyên văn.
    expect(src).toContain("unit: filtered && q ? `mục cách dùng thuốc khớp “${q}”` : 'mục cách dùng thuốc'");
    expect(src).toContain(
      'Trang {formatNumber(effectivePage)}/{formatNumber(totalPages)} — tổng {formatNumber(filtered?.length ?? 0)} mục.',
    );
  });
});
