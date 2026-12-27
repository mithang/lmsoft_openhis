import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2735 (review134 X-36, slice3): nhãn đếm 3 trạng thái
 * loading/lỗi/rỗng-thật cho họ panel select tra cứu chưa có
 * pagedCountStateLabel sau dot-2730 (Notice/WardBed/ModuleButton):
 * ProductUnitSelectClient, AgriSelectClient, WardHeadSelectClient.
 *
 * Planning (rà grep pagedCountStateLabel toàn portal, loại họ đã
 * làm Diagnose/Dictionary/Notice/WardBed/ModuleButton/Users/
 * Catalog/Orgs/SystemApps/DutyDoctors/Staff/home): 3 panel cùng
 * mẫu nút "Tải danh sách…" — idle chưa tải im lặng (không nói
 * tổng chưa xác định, dễ đọc như rỗng), loading chỉ dòng
 * role=status, lỗi chỉ role=alert, rỗng thật chỉ câu "chưa có…"
 * không "Tổng 0", nhãn "{filtered} … khớp" chỉ trong branch
 * rows.length>0. Tải lại đã xóa rows cũ (dot-2673) nên không kẹt
 * tổng cũ, nhưng vẫn thiếu một dòng đếm bền vững phân biệt
 * chưa-tải/đang-tải/lỗi/rỗng-thật như DataTables
 * processing/zeroRecords + GOV.UK/NHS status text.
 *
 * Review (senior UI/UX tự approve): một dòng đếm bền vững phía
 * trên branch loading/rỗng/bảng, helper dùng chung
 * pagedCountStateLabel showPage:false (panel không phân trang,
 * không bịa đoạn trang). Idle -> "Chưa tải danh sách — chưa xác
 * định tổng số …", loading -> "Đang tải — chưa xác định…", lỗi
 * -> "Không tải được dữ liệu — chưa xác định…" (lỗi/loading
 * thắng total), thành công "Tổng N …" (rỗng thật Tổng 0 cạnh
 * câu rỗng nguyên văn), nhãn filtered khớp nguyên văn giữ trong
 * branch bảng. Dòng đếm không aria-live: loading role=status +
 * lỗi role=alert + nhãn khớp aria-live hiện hữu đã announce,
 * tránh đọc trùng (mẫu ModuleButton dot-2730). Không đổi
 * payload/nghiệp vụ/testid branch; X-36 giữ PARTIAL, không tự
 * promote (live-check residual web-checker sau merge + rebuild,
 * write-free).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const occurrences = (src: string, needle: string) =>
  src.split(needle).length - 1;

const FAMILY = [
  {
    rel: 'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
    testid: 'product-unit-count',
    unit: 'đơn vị sản phẩm hiệu lực',
    totalExpr: 'total: rows !== null ? rows.length : null',
    emptyText: 'Chưa có đơn vị sản phẩm nào đang hiệu lực.',
    filteredText: '{filtered.length} đơn vị khớp',
    loadingText: 'Đang tải danh sách đơn vị hiệu lực…',
  },
  {
    rel: 'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
    testid: 'agri-count',
    unit: 'phân loại BH nông nghiệp hiệu lực',
    totalExpr: 'total: rows !== null ? rows.length : null',
    emptyText:
      'Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực.',
    filteredText: '{filtered.length} phân loại khớp',
    loadingText: 'Đang tải danh sách phân loại hiệu lực…',
  },
  {
    rel: 'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
    testid: 'ward-head-count',
    unit: 'nhân viên phụ trách khu bệnh hiệu lực',
    totalExpr:
      'total: rows !== null && loadedXz !== null ? rows.length : null',
    emptyText: 'Cơ sở hiện tại chưa có nhân viên vai',
    filteredText: '{filtered.length} nhân viên vai',
    loadingText: 'Đang tải danh sách nhân viên phụ trách khu bệnh…',
  },
] as const;

describe('dot-2735 review134 X-36 nhãn đếm ProductUnit/Agri/WardHead 3 trạng thái', () => {
  it('helper showPage:false: loading/lỗi/rỗng-thật phân biệt, total cũ không thắng', () => {
    for (const { unit } of FAMILY) {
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

  for (const item of FAMILY) {
    it(`${item.testid}: nhãn đếm bền vững idle/loading/lỗi/loaded trước branch panel`, () => {
      const src = read(item.rel);
      expect(src).toContain('pagedCountStateLabel');
      if (item.testid === 'ward-head-count') {
        // dot-2913 supersede: unit động gắn hậu tố vai loadedXz,
        // fallback literal khi chưa tải vai nào.
        expect(src).toContain(
          '`nhân viên phụ trách khu bệnh hiệu lực — vai ${wardHeadRole(loadedXz).label}`',
        );
        expect(src).toContain(`: '${item.unit}',`);
      } else {
        expect(src).toContain(`unit: '${item.unit}'`);
      }
      expect(src).toContain('showPage: false');
      expect(src).toContain('loading: busy');
      expect(src).toContain('error,');
      expect(src).toContain(item.totalExpr);
      // Idle chưa tải ghi rõ chưa xác định, không im lặng/rỗng giả.
      expect(src).toContain(
        `Chưa tải danh sách — chưa xác định tổng số ${item.unit}`,
      );
      expect(src).toContain('rows === null && !busy && !error');
      // Câu rỗng thật + nhãn filtered khớp + dòng loading nguyên văn.
      expect(src).toContain(item.emptyText);
      expect(src).toContain(item.filteredText);
      expect(src).toContain(item.loadingText);
      expect(occurrences(src, `data-testid="${item.testid}"`)).toBe(1);
      const countLine =
        src.split('\n').find((l) => l.includes(item.testid)) ?? '';
      expect(countLine).not.toContain('aria-live');
      const countAt = src.indexOf(`data-testid="${item.testid}"`);
      expect(countAt).toBeLessThan(src.indexOf(item.loadingText));
      expect(countAt).toBeLessThan(src.indexOf(item.emptyText));
      expect(countAt).toBeLessThan(src.indexOf(item.filteredText));
    });
  }

  it('docs data-counts-matrix ghi cập nhật dot-2735, X-36 giữ PARTIAL', () => {
    const docs = read('docs/data-counts-matrix.md');
    expect(docs).toContain(
      '## Cập nhật dot-2735 (review134, X-36 nhãn đếm ProductUnit/Agri/WardHead)',
    );
    expect(docs).toContain('dot2735-basehosp-review134-x36-labels.test.ts');
  });
});
