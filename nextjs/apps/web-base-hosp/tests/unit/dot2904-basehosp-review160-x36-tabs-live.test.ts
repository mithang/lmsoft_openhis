import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2904 (review160 X-36, slice5): khóa selector/label tab-chọn
 * còn lại sau dot-2888/dot-2895 (Combination/ModuleButton/
 * ItemsData/Organize/Gzyb/AdminReset đã exercised PASS r159 8/9,
 * Antibiotic FAIL thuộc slice1 vòng này — không đụng file đó).
 *
 * Planning → Review (senior tự approve, ghi trong doc
 * data-counts-matrix.md mục dot-2904): nghiên cứu mẫu HIS
 * master-data + APG tablist — mỗi tab/panel/select-chọn một
 * selector bền vững (id + data-testid) và một nhãn đếm đúng scope
 * đang chọn; panel không có endpoint đọc ghi "chưa xác định",
 * không Tổng 0/rỗng giả; nhãn toàn trang không thay nhãn theo
 * khu/tab đang chọn. Audit 3 tablist (Combination,
 * CommonLibraryTabs 5 tab, WardBed 2 tab + select khu) + select
 * chọn thiếu id (ProductUnit/Agri/WardHead/UserSelectorTree).
 * Defect thật: (1) WardBed panel giường không nhãn đếm theo khu
 * đang chọn (chỉ nhãn toàn trang ward-bed-count), panel chờ xếp
 * không nhãn đếm — đọc như rỗng 0 trong khi chưa có endpoint;
 * (2) 4 select chọn không id/testid nên driver phải bám text nhãn
 * (dễ conflated khi trang nhiều select); (3) tab CommonLibrary
 * thiếu data-testid đồng bộ mẫu WardBed/Combination-count.
 * X-36 giữ PARTIAL, worker không login/build/tự promote.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2904 X-36 tab-chọn còn lại: selector/label khóa + bảng live', () => {
  it('WardBed: panel giường có nhãn đếm theo khu đang chọn, chờ xếp ghi chưa xác định', () => {
    const src = read('src/components/WardBedClient.tsx');
    // Nhãn toàn trang giữ nguyên, không thay nhãn scope khu.
    expect(src).toContain('data-testid="ward-bed-count"');
    expect(src).toContain('data-testid="ward-bed-area-count"');
    expect(src).toContain('bedCells.length');
    expect(src).toContain('giường đang có bệnh nhân');
    expect(src).toContain('selectedAreaName');
    // Chờ xếp: chưa có endpoint -> chưa xác định, không Tổng 0.
    expect(src).toContain('data-testid="ward-bed-waiting-count"');
    expect(src).toContain('Chưa xác định tổng số chờ xếp giường');
    expect(src).not.toContain('Tổng 0 chờ xếp');
    // Selector tab/khu bền vững cho driver.
    for (const anchor of [
      'id="ward-bed-area"',
      'data-testid="area-select"',
      'id="ward-bed-tab-giuong"',
      'data-testid="tab-giuong"',
      'id="ward-bed-tab-cho-xep"',
      'data-testid="tab-cho-xep"',
      'id="ward-bed-panel-giuong"',
      'id="ward-bed-panel-cho-xep"',
    ]) {
      expect(src, anchor).toContain(anchor);
    }
  });

  it('CommonLibraryTabs: 5 tab có id + data-testid, panel labelledby tab active', () => {
    const src = read('src/components/CommonLibraryTabs.tsx');
    expect(src).toContain('id={`common-library-tab-${t.key}`}');
    expect(src).toContain('data-testid={`common-library-tab-${t.key}`}');
    expect(src).toContain('aria-labelledby={`common-library-tab-${active}`}');
    expect(src).toContain('<BaseCrudClient key={active} config={config} />');
    for (const anchor of [
      "{ key: 'yp', label: 'Thuốc cơ bản' }",
      "{ key: 'sfdl', label: 'Nhóm thu phí lớn cơ bản' }",
      "{ key: 'hc', label: 'Vật tư cơ bản' }",
      "{ key: 'sfxm', label: 'Hạng mục thu phí cơ bản' }",
      "{ key: 'yzpc', label: 'Tần suất y lệnh' }",
      "title: 'Nhóm thu phí lớn cơ bản'",
      "title: 'Vật tư cơ bản'",
      "title: 'Hạng mục thu phí cơ bản'",
      "title: 'Tần suất y lệnh'",
    ]) {
      expect(src, anchor).toContain(anchor);
    }
    // Tab yp title section riêng ở page (driver scope theo title).
    const page = read('src/app/he-thong/thu-vien-chung/page.tsx');
    expect(page).toContain('title: "Thư viện dùng chung"');
  });

  it('select chọn còn lại có id + data-testid bền vững, nhãn đếm riêng giữ nguyên', () => {
    const cases: Array<[string, string[]]> = [
      [
        'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
        ['id="product-unit-select"', 'data-testid="product-unit-select"', 'data-testid="product-unit-count"', "aria-controls={selected ? 'product-unit-fill-preview' : undefined}"],
      ],
      [
        'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
        ['id="agri-select"', 'data-testid="agri-select"', 'data-testid="agri-count"', "aria-controls={selected ? 'agri-fill-preview' : undefined}"],
      ],
      [
        'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
        ['id="ward-head-role-select"', 'data-testid="ward-head-role-select"', 'data-testid="ward-head-count"'],
      ],
      [
        'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx',
        ['id="user-selector-callback-type"', 'data-testid="user-selector-callback-type"'],
      ],
    ];
    for (const [rel, anchors] of cases) {
      const src = read(rel);
      for (const anchor of anchors) expect(src, `${rel} ${anchor}`).toContain(anchor);
    }
  });

  it('Combination tab/count đã khóa r158-r159 không hồi quy (audit PASS cả base)', () => {
    const src = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(src).toContain('id={`combination-tab-${t.id}`}');
    expect(src).toContain('data-testid="combination-system-count"');
    expect(src).toContain('data-testid="combination-yb-count"');
    expect(src).toContain('id={`combination-datasource-${tab.id}`}');
  });

  it('doc dot-2904 có bảng live-check chính xác từng tab/select + residual', () => {
    const doc = read('docs/data-counts-matrix.md');
    const section = doc.split('## Cập nhật dot-2904')[1];
    expect(section).toBeTruthy();
    expect(section).toContain('X-36 giữ PARTIAL');
    expect(section).toContain('senior tự approve');
    expect(section).toContain('0 POST ghi');
    for (const anchor of [
      '/he-thong/thu-vien-chung',
      '#common-library-tab-yp',
      '#common-library-tab-sfdl',
      '#common-library-tab-hc',
      '#common-library-tab-sfxm',
      '#common-library-tab-yzpc',
      'section[aria-label="Thư viện dùng chung"] [data-testid="base-crud-count"]',
      'section[aria-label="Nhóm thu phí lớn cơ bản"] [data-testid="base-crud-count"]',
      'section[aria-label="Vật tư cơ bản"] [data-testid="base-crud-count"]',
      'section[aria-label="Hạng mục thu phí cơ bản"] [data-testid="base-crud-count"]',
      'section[aria-label="Tần suất y lệnh"] [data-testid="base-crud-count"]',
      '/thanh-toan/giuong-benh',
      '#ward-bed-area',
      'ward-bed-area-count',
      'ward-bed-waiting-count',
      'Chưa xác định tổng số chờ xếp giường',
      '/san-pham/don-vi-san-pham',
      '#product-unit-select',
      'product-unit-count',
      '/thanh-toan/phan-loai-bao-hiem-nong-nghiep',
      '#agri-select',
      'agri-count',
      '/thanh-toan/khu-phong',
      '#ward-head-role-select',
      'ward-head-count',
      'Antibiotic',
      'slice1',
    ]) {
      expect(section, anchor).toContain(anchor);
    }
  });
});
