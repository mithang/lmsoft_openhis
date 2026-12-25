import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2722 (review132 X-36, slice2; respawn kế hoạch dot-2717
 * r131 slice3 BLOCKED execution-risk): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho OrgsClient, SystemAppsClient,
 * DutyDoctors — họ lưới chỉ-đọc lọc phía client còn lại sau
 * dot-2709 (Users/Staff/Catalog/trang chủ).
 *
 * Planning: nhãn đếm Orgs/Apps (`Tổng số: filtered/total cơ
 * sở|ứng dụng`) chỉ render sau tải thành công; loading/lỗi
 * early-return toàn màn không có nhãn đếm, form tìm kiếm cũng
 * unmount. DutyDoctors nhãn `Tổng số: N bác sĩ.` chỉ ở branch
 * bảng, rỗng thật (vendor luôn trả rỗng) không có "Tổng 0",
 * loading/lỗi branch riêng không nhãn đếm.
 *
 * Review (senior UI/UX tự approve): mẫu DataTables
 * processing/zeroRecords + GOV.UK/NHS status text như
 * dot-2687/2694/2709, gương CatalogClient/StaffClient — một
 * dòng đếm bền vững phía trên branch loading/lỗi/bảng, form
 * tìm kiếm giữ nguyên vị trí/hiện cả khi tải/lỗi để không mất
 * ngữ cảnh lọc (từ khóa gõ lúc tải áp dụng khi dữ liệu về).
 * Loading -> "Đang tải — chưa xác định tổng số …", lỗi ->
 * "Không tải được dữ liệu — chưa xác định …" (không tổng giả,
 * lỗi thắng total cũ), rỗng thật mới hiện tổng 0 ở nhãn thành
 * công nguyên văn hiện hữu (kèm hậu tố từ khóa Orgs/Apps, dấu
 * chấm cuối DutyDoctors) và nguyên data-testid đếm. Ba lưới
 * không phân trang nên showPage:false, không bịa đoạn trang.
 * Announcer sr-only dot-2712 của Orgs/Apps giữ nguyên trong
 * branch thành công (dòng đếm không aria-live, tránh đọc từng
 * ký tự gõ/trùng announcer); DutyDoctors giữ aria-live polite
 * trên dòng đếm như hiện hữu. Không đổi payload/nghiệp vụ;
 * X-36 giữ PARTIAL, không tự promote (live-check residual
 * web-checker sau merge + rebuild).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) => src.split(needle).length - 1;

const SEARCH_GRIDS = [
  {
    file: 'src/components/OrgsClient.tsx',
    countId: 'data-testid="orgs-count"',
    errorId: 'data-testid="orgs-error"',
    loadingId: 'data-testid="orgs-loading"',
    tableId: 'data-testid="orgs-table"',
    unit: "unit: 'cơ sở'",
    loading: 'loading: orgs === null && !error',
    success: 'Tổng số: ${filtered.length} / ${orgs.length} cơ sở',
  },
  {
    file: 'src/components/SystemAppsClient.tsx',
    countId: 'data-testid="apps-count"',
    errorId: 'data-testid="apps-error"',
    loadingId: 'data-testid="apps-loading"',
    tableId: 'data-testid="apps-table"',
    unit: "unit: 'ứng dụng'",
    loading: 'loading: apps === null && !error',
    success: 'Tổng số: ${filtered.length} / ${apps.length} ứng dụng',
  },
] as const;

describe('dot-2722 review132 X-36 nhãn đếm Orgs/SystemApps/DutyDoctors 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const unit of ['cơ sở', 'ứng dụng', 'bác sĩ']) {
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
      expect(failed).toBe(`Không tải được dữ liệu — chưa xác định tổng số ${unit}`);
      expect(empty).toBe(`Tổng 0 ${unit}`);
      expect(new Set([loading, failed, empty]).size).toBe(3);
      expect(
        pagedCountStateLabel({
          loading: false, error: 'x', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).not.toContain('Tổng 12');
      expect(
        pagedCountStateLabel({
          loading: true, error: 'x', total: 12, unit,
          page: 1, totalPages: null, showPage: false,
        }),
      ).not.toContain('Tổng 12');
    }
  });

  it('Orgs/SystemApps: một nhãn đếm bền vững sau form, trước branch lỗi/loading/bảng', () => {
    for (const g of SEARCH_GRIDS) {
      const src = read(g.file);
      expect(src, g.file).toContain('pagedCountStateLabel');
      expect(src, g.file).toContain(g.unit);
      expect(src, g.file).toContain('showPage: false');
      expect(src, g.file).toContain(g.loading);
      expect(src, g.file).toContain(g.success);
      // Không còn early-return loading/lỗi toàn màn.
      expect(src, g.file).not.toContain('if (error) {');
      expect(src, g.file).not.toMatch(/if \(!(orgs|apps)\) return/);
      // Đúng một dòng đếm, sau form tìm kiếm, trước mọi branch.
      expect(occurrences(src, g.countId), g.file).toBe(1);
      const countAt = src.indexOf(g.countId);
      expect(countAt, g.file).toBeGreaterThan(src.indexOf('role="search"'));
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.errorId));
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.loadingId));
      expect(countAt, g.file).toBeLessThan(src.indexOf(g.tableId));
      // Announcer dot-2712 giữ nguyên: 1 sr-only role=status,
      // dòng đếm không aria-live (tránh đọc trùng/từng ký tự).
      expect(src.match(/className="sr-only" role="status"/g), g.file).toHaveLength(1);
      expect(src, g.file).not.toContain(`${g.countId} aria-live`);
    }
  });

  it('DutyDoctors: nhãn đếm aria-live bền vững trước branch lỗi/loading/rỗng/bảng', () => {
    const src = read('src/components/DutyDoctors.tsx');
    expect(src).toContain('pagedCountStateLabel');
    expect(src).toContain("unit: 'bác sĩ'");
    expect(src).toContain('showPage: false');
    expect(src).toContain('loading: rows === null && !loadError');
    expect(src).toContain('Tổng số: ${rows.length} bác sĩ.');
    expect(occurrences(src, 'data-testid="duty-doctors-count"')).toBe(1);
    const countLine =
      src.split('\n').find((l) => l.includes('duty-doctors-count')) ?? '';
    expect(countLine).toContain('aria-live="polite"');
    const countAt = src.indexOf('data-testid="duty-doctors-count"');
    expect(countAt).toBeLessThan(src.indexOf('data-testid="duty-doctors-error"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="duty-doctors-loading"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="duty-doctors-empty"'));
    expect(countAt).toBeLessThan(src.indexOf('data-testid="duty-doctors-table"'));
  });

  it('docs data-counts-matrix ghi cập nhật dot-2722, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain('## Cập nhật dot-2722 (review132, X-36 nhãn đếm Orgs/SystemApps/DutyDoctors)');
    expect(docs).toContain('dot2722-basehosp-review132-x36-labels.test.ts');
  });
});
