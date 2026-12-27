import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2917 (review162 X-36, slice4): đính chính tab 11 dòng sau
 * live r161 (6/11 PASS; WardBed 3 dòng Sett shed, ProductUnit/
 * Agri options rỗng).
 *
 * Planning → Review (senior tự approve, ghi trong doc
 * data-counts-matrix.md mục dot-2917): options rỗng r161 là
 * chưa bấm Tải (nhãn "Chưa tải danh sách"), không phải data
 * rỗng — defect selector là select chỉ mount khi rows>0 nên
 * chưa tải/lỗi/rỗng thật vắng mặt giống nhau; select nay luôn
 * mounted disabled + prompt đúng trạng thái. WardBed defect
 * all-or-nothing: Sett shed làm mất khu/quan hệ BaseAPI + tab
 * chờ xếp; nay 3 nguồn độc lập, lỗi nguồn nào ghi chưa xác
 * định đúng scope nguồn đó, residual Sett ghi rõ, không Tổng
 * 0/rỗng giả, không tự bật Sett. Không hardcode số demo (lưới
 * ProductUnit 48 / Agri scoped 1 là số đo cũ trong doc, select
 * tập con zt=1 chưa đo — không suy). X-36 giữ PARTIAL tới
 * live-check sau merge+rebuild; worker không
 * login/DB/deploy/merge/push/xóa MVC/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2917 X-36 tab 11 dòng đính chính r161', () => {
  it('ProductUnit/Agri: select luôn mounted, prompt đúng trạng thái, rỗng thật có testid', () => {
    const cases = [
      [
        'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
        'product-unit',
        'Chưa có đơn vị sản phẩm nào đang hiệu lực (rỗng thật).',
      ],
      [
        'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
        'agri',
        'Cơ sở hiện tại chưa có phân loại BH nông nghiệp nào đang hiệu lực (rỗng thật).',
      ],
    ] as const;
    for (const [rel, prefix, emptyPrompt] of cases) {
      const src = read(rel);
      expect(src, prefix).toContain(`id="${prefix}-select"`);
      expect(src, prefix).toContain(`data-testid="${prefix}-empty"`);
      expect(src, prefix).toContain('const selectPrompt = busy');
      expect(src, prefix).toContain(
        "'Chưa tải danh sách — bấm nút Tải phía trên'",
      );
      expect(src, prefix).toContain(
        "'Không tải được danh sách — chưa xác định'",
      );
      expect(src, prefix).toContain(emptyPrompt);
      expect(src, prefix).toContain("'==Vui lòng chọn=='");
      expect(src, prefix).toContain('<option value="">{selectPrompt}</option>');
      // Disabled tới khi có dòng khớp: chưa tải/đang tải/lỗi/rỗng
      // thật/lọc rỗng đều không chọn được, không prompt chọn giả.
      expect(src, prefix).toContain(
        'disabled={busy || rows === null || filtered.length === 0}',
      );
      // Select nằm ngoài branch rows>0 (mount trước branch bảng):
      // vị trí select < vị trí branch bảng/filtered-count.
      const selectAt = src.indexOf(`id="${prefix}-select"`);
      const branchAt = src.indexOf('{rows !== null && rows.length > 0 ? (');
      expect(selectAt, prefix).toBeGreaterThanOrEqual(0);
      expect(branchAt, prefix).toBeGreaterThan(selectAt);
    }
  });

  it('WardBed: 3 nguồn độc lập allSettled, Sett shed ghi residual chưa xác định', () => {
    const src = read('src/components/WardBedClient.tsx');
    expect(src).toContain('Promise.allSettled');
    expect(src).toContain('settError');
    expect(src).toContain('areaError');
    expect(src).toContain('relationsError');
    // Residual Sett ghi rõ, không Tổng 0/rỗng giả khi shed.
    expect(src).toContain('data-testid="ward-bed-sett-error"');
    expect(src).toContain('Sett.API không khả dụng');
    expect(src).toContain(
      'Chưa xác định tổng số giường đang có bệnh nhân — Sett.API không khả dụng',
    );
    expect(src).toContain('data-testid="bed-grid-unavailable"');
    expect(src).toContain('Chưa xác định (Sett.API không khả dụng)');
    // Rỗng thật chỉ khi Sett tải được.
    expect(src).toContain('data-testid="bed-grid-empty"');
    expect(src.indexOf('bed-grid-unavailable')).toBeLessThan(
      src.indexOf('bed-grid-empty'),
    );
    // Khu/quan hệ BaseAPI lỗi cũng chưa xác định đúng scope.
    expect(src).toContain('data-testid="ward-bed-area-error"');
    expect(src).toContain('data-testid="ward-bed-relations-error"');
    expect(src).toContain('data-testid="area-widgets-unavailable"');
    expect(src).toContain('data-testid="relations-unavailable"');
    expect(src).toContain(
      'Chưa xác định tổng số dòng quan hệ khoa–khu — chưa tải được từ BaseAPI',
    );
    // Nhãn thật khi tải được giữ nguyên (dot-2913 N≤M);
    // dot-2933 tách 2 vế theo nguồn nên assert từng vế.
    expect(src).toContain('`${areaCounts.length} khu bệnh`');
    expect(src).toContain('`${patients.length} bệnh nhân nội trú`');
    expect(src).toContain('Tổng {bedCells.length} giường đang có bệnh nhân');
    expect(src).toContain('Tổng {relationRows.length} dòng quan hệ khoa–khu');
    // Tab chờ xếp + nhãn chờ xếp vẫn mount ngoài branch lỗi.
    expect(src).toContain('id="ward-bed-tab-cho-xep"');
    expect(src).toContain('data-testid="ward-bed-waiting-count"');
    // Không còn all-or-nothing throw theo từng nguồn.
    expect(src).not.toContain("throw new Error(typeof aJson.error");
    expect(src).not.toContain('Không tải được sơ đồ giường');
  });

  it('doc: đính chính 11 dòng, chẩn đoán chưa-bấm-Tải/Sett shed, không bịa số select', () => {
    const doc = read('docs/data-counts-matrix.md');
    const at = doc.indexOf('## Cập nhật dot-2917');
    expect(at).toBeGreaterThanOrEqual(0);
    const section = doc.slice(at);
    for (const anchor of [
      'senior tự approve',
      '6/11',
      'chưa bấm Tải, không phải',
      'data rỗng',
      '#product-unit-load-btn',
      '#agri-load-btn',
      'product-unit-empty',
      'agri-empty',
      'ward-bed-sett-error',
      'bed-grid-unavailable',
      'residual, không PASS',
      'không tự bật Sett',
      'chưa đo riêng',
      'chưa đo `zt`',
      '0 POST ghi',
      'X-36 giữ PARTIAL',
      'không kế thừa PASS r161',
    ]) {
      expect(section, anchor).toContain(anchor);
    }
    // Không suy Tổng select từ số lưới đã đo.
    expect(section).not.toContain('Tổng 48 đơn vị sản phẩm hiệu lực');
    expect(section).not.toContain('Tổng 1 phân loại BH nông nghiệp hiệu lực');
  });
});
