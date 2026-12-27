import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2913 (review161 X-36, slice6b — respawn dot-2911 audit):
 * sửa 5 defect nhãn/scope còn lại của bảng 11 dòng dot-2904.
 *
 * Planning → Review (senior tự approve, ghi trong doc
 * data-counts-matrix.md mục dot-2913): nhãn đếm phải gắn đúng
 * scope đã tải (vai loadedXz), không để số cũ đứng dưới scope
 * mới khi đổi select chưa bấm Tải; preview không sống ngoài
 * scope lọc (đổi keyword xóa selection, như load dot-2673);
 * mỗi ô lọc/dòng khớp một selector bền vững để sweep phân biệt
 * scope lọc vs toàn bộ; nhãn toàn trang WardBed không quá scope
 * (patients = mọi BN nội trú Sett trả, ô giường N ≤ M vì lọc
 * cw+zyh). Không hardcode số demo, không đổi payload/nghiệp vụ,
 * không đụng Antibiotic. X-36 giữ PARTIAL tới live-check sau
 * merge+rebuild; worker không login/DB/deploy/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2913 X-36 tab 11 dòng: 5 defect audit slice6', () => {
  it('WardHead: nhãn Tổng gắn hậu tố vai loadedXz, đổi vai chưa tải ghi chưa xác định', () => {
    const src = read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
    expect(src).toContain('data-testid="ward-head-count"');
    // Hậu tố vai đã tải trong unit của nhãn loaded.
    expect(src).toContain('— vai ${wardHeadRole(loadedXz).label}');
    // Stale-scope: select khác vai đã tải -> chưa xác định vai mới,
    // số cũ chỉ hiện kèm nhãn vai cũ.
    expect(src).toContain('xz !== loadedXz');
    expect(src).toContain('Chưa tải vai');
    expect(src).toContain('chưa xác định tổng số nhân viên vai này');
    expect(src).toContain('đang hiện Tổng ${rows.length}');
  });

  it('preview stale theo keyword: đổi từ khóa xóa selection 3 họ', () => {
    const wardHead = read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx');
    const productUnit = read('src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx');
    const agri = read('src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx');
    expect(wardHead).toContain("setSelectedGh('');");
    expect(productUnit).toContain("setSelectedId('');");
    expect(agri).toContain("setSelectedCode('');");
    // Handler keyword phải là chỗ xóa (không chỉ load dot-2673):
    // mỗi file có onChange keyword kèm xóa selection trong cùng handler.
    for (const [src, clear] of [
      [wardHead, "setSelectedGh('')"],
      [productUnit, "setSelectedId('')"],
      [agri, "setSelectedCode('')"],
    ] as const) {
      const at = src.indexOf('id="');
      expect(at).toBeGreaterThanOrEqual(0);
      const keywordAt = src.search(/-keyword"/);
      expect(keywordAt).toBeGreaterThanOrEqual(0);
      const handler = src.slice(keywordAt, keywordAt + 400);
      expect(handler).toContain('setKeyword(e.target.value)');
      expect(handler).toContain(clear);
    }
  });

  it('selector keyword + filtered-count 3 họ chọn', () => {
    const cases = [
      ['src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx', 'product-unit'],
      ['src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx', 'agri'],
      ['src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx', 'ward-head'],
    ] as const;
    for (const [rel, prefix] of cases) {
      const src = read(rel);
      expect(src, prefix).toContain(`id="${prefix}-keyword"`);
      expect(src, prefix).toContain(`data-testid="${prefix}-keyword"`);
      expect(src, prefix).toContain(`data-testid="${prefix}-filtered-count"`);
      // Nhãn Tổng toàn bộ giữ nguyên, phân biệt với dòng khớp.
      expect(src, prefix).toContain(`data-testid="${prefix}-count"`);
    }
  });

  it('WardBed: nhãn toàn trang đúng scope N≤M + relations-count riêng', () => {
    const src = read('src/components/WardBedClient.tsx');
    // patients = mọi BN nội trú Sett trả, không phải chỉ có giường.
    expect(src).not.toContain('bệnh nhân nội trú có giường');
    // dot-2933 tach 2 ve theo nguon (render thanh cong van
    // "N khu benh · M benh nhan noi tru").
    expect(src).toContain('`${areaCounts.length} khu bệnh`');
    expect(src).toContain('`${patients.length} bệnh nhân nội trú`');
    // dot-2933: bo pagedCountStateLabel gop nguon, chua xac
    // dinh ghi rieng tung ve.
    expect(src).toContain("'Chưa xác định tổng số bệnh nhân nội trú'");
    // Đếm quan hệ khoa–khu có testid + Tổng riêng, không conflated
    // với nhãn giường cùng trang (khóa dot1934 '{relationRows.length} dòng' vẫn đúng).
    expect(src).toContain('data-testid="ward-bed-relations-count"');
    expect(src).toContain('Tổng {relationRows.length} dòng quan hệ khoa–khu');
    // Nhãn theo khu giữ nguyên scope bedCells.
    expect(src).toContain('data-testid="ward-bed-area-count"');
    expect(src).toContain('Tổng {bedCells.length} giường đang có bệnh nhân');
  });

  it('doc: bảng live 11 dòng đính chính thao tác load-btn/option + N≤M', () => {
    const doc = read('docs/data-counts-matrix.md');
    const at = doc.indexOf('## Cập nhật dot-2913');
    expect(at).toBeGreaterThanOrEqual(0);
    const section = doc.slice(at);
    for (const anchor of [
      '#product-unit-load-btn',
      '#agri-load-btn',
      '#ward-head-load-btn',
      'option value khác rỗng đầu tiên',
      'N ≤ M',
      'ward-bed-relations-count',
      'product-unit-filtered-count',
      'agri-filtered-count',
      'ward-head-filtered-count',
      '#product-unit-keyword',
      '#agri-keyword',
      '#ward-head-keyword',
      'chưa xác định vai mới',
    ]) {
      expect(section, anchor).toContain(anchor);
    }
    // Kỳ vọng sai dot-2904 dòng 6 không lặp lại trong mục đính chính.
    expect(section).not.toContain('N = M bệnh nhân');
    expect(section).not.toContain('chọn option thứ 2');
  });
});
