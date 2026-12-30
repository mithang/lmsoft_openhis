import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3307 PREMIUM phụ web-base-hosp: nâng thật các màn SẢN PHẨM +
 * PHỤC HỒI + THÔNG BÁO còn đơn giản (hero gradient + eyebrow + chip
 * điểm chính, thẻ hướng dẫn trạng thái hộp tin, panel đối chiếu đơn
 * vị thẻ/bảng/trạng thái rỗng/dòng đang chọn), tiếng Việt có dấu.
 * Chỉ trình bày: config CRUD/action/API/route/quyền/form-binding,
 * id/testid/aria và logic tải/lọc/chọn giữ nguyên.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const crudPages: Array<[string, string, string, string]> = [
  [
    'src/app/san-pham/loai-san-pham/page.tsx',
    'Danh mục sản phẩm · Base HOSP',
    'Loại sản phẩm',
    'ProductType_GetTypeGridJson',
  ],
  [
    'src/app/san-pham/phuong-thuc-nhap-xuat/page.tsx',
    'Danh mục sản phẩm · Base HOSP',
    'Phương thức nhập/xuất',
    'ProductCrkfs_GetCrkfsGridJson',
  ],
  [
    'src/app/san-pham/don-vi-san-pham/page.tsx',
    'Danh mục sản phẩm · Base HOSP',
    'Đơn vị sản phẩm',
    'ProductUnit_GetUnitGridJson',
  ],
  [
    'src/app/phuc-hoi/phan-loai-phi/page.tsx',
    'Phục hồi chức năng · Base HOSP',
    'Phân loại phí phục hồi',
    'RehabChargeClassification_GetRehabChargeClassificationList',
  ],
  [
    'src/app/phuc-hoi/hang-muc-phi/page.tsx',
    'Phục hồi chức năng · Base HOSP',
    'Hạng mục phí phục hồi',
    'RehabChargeItem_GetRehabChargeItemList',
  ],
  [
    'src/app/phuc-hoi/doi-chieu-hang-muc/page.tsx',
    'Phục hồi chức năng · Base HOSP',
    'Đối chiếu hạng mục',
    'RehabChargeItemComparison_GetRehabChargeItemComparisonList',
  ],
];

describe('dot-3307 hero sản phẩm + phục hồi', () => {
  it.each(crudPages)(
    '%s đầu trắng full ngang, h1 duy nhất có dấu, action gốc giữ nguyên',
    (path, eyebrow, title, listAction) => {
      const page = read(path);
      expect(page).toContain('w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white');
      expect(page).not.toContain('bg-gradient');
      expect(page).toContain(eyebrow);
      expect(page).toContain('font-bold');
      expect(page).toContain(`aria-label="Điểm chính của màn ${title}"`);
      expect(page).toContain('Dữ liệu thật qua API gốc');
      // h1 trần cũ đã thay bằng hero; chỉ còn một h1.
      expect(page).not.toContain('text-2xl font-bold text-slate-900');
      expect(page.match(/<h1/g)).toHaveLength(1);
      // Nghiệp vụ không đổi: listAction + BaseCrudClient vẫn nguyên.
      expect(page).toContain(`listAction: '${listAction}'`);
      expect(page).toContain('<BaseCrudClient config={{');
    },
  );

  it('chip điểm chính đúng nội dung thật từng màn', () => {
    expect(read(crudPages[0][0])).toContain('Cây cấp trên hiệu lực');
    expect(read(crudPages[1][0])).toContain('Nhập kho');
    expect(read(crudPages[1][0])).toContain('Xuất kho');
    expect(read(crudPages[2][0])).toContain('Panel đối chiếu chỉ đọc');
    expect(read(crudPages[3][0])).toContain('Mã đầu chữ');
    expect(read(crudPages[4][0])).toContain('Số lần dịch vụ');
    expect(read(crudPages[4][0])).toContain('Theo thời lượng');
    expect(read(crudPages[5][0])).toContain('Đơn giá HIS');
    expect(read(crudPages[5][0])).toContain('Thời lượng HIS');
  });
});

describe('dot-3307 panel đối chiếu đơn vị sản phẩm', () => {
  const client = read(
    'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
  );

  it('thẻ trắng full ngang, bảng zebra/hover, dòng đang chọn + badge', () => {
    expect(client).toContain('mt-6 w-full max-w-none space-y-4 rounded-lg border border-slate-200 bg-white');
    expect(client).toContain('Đối chiếu trước khi nhập · Chỉ đọc');
    expect(client).toContain('odd:bg-white even:bg-slate-50/60 hover:bg-slate-50/70');
    expect(client).toContain("data-selected={r.Id === selectedId ? 'true' : undefined}");
    expect(client).toContain('Đang chọn');
    expect(client).toContain('focus:ring-2 focus:ring-[#003087]/20');
  });

  it('trạng thái rỗng/đang tải thẻ trắng, hợp đồng cũ giữ nguyên', () => {
    expect(client).toContain('data-testid="product-unit-empty"');
    expect(client).toContain('rounded-lg border border-dashed border-slate-300 bg-white');
    expect(client).toContain('Chưa có đơn vị sản phẩm nào đang hiệu lực.');
    for (const id of [
      'product-unit-load-btn',
      'product-unit-results',
      'product-unit-count',
      'product-unit-empty',
      'product-unit-select',
      'product-unit-filtered-count',
      'product-unit-fill-preview',
    ]) {
      expect(client).toContain(id);
    }
    expect(client).toContain('fetchProductUnits(browserFetch)');
    expect(client).toContain('filterProductUnits(rows, keyword)');
  });
});

describe('dot-3307 thẻ hướng dẫn thông báo', () => {
  const page = read('src/app/thong-bao/page.tsx');

  it('3 thẻ có dấu, nói rõ trống không đồng nghĩa đã đọc hết', () => {
    expect(page).toContain('aria-label="Cách đọc thông báo trên màn này"');
    expect(page).toContain('Hộp tin chỉ đọc');
    expect(page).toContain('Hộp tin trống nghĩa là gì');
    expect(page).toContain('không ghi trạng thái đã đọc');
    expect(page).toContain('trống không đồng nghĩa đã đọc hết');
    expect(page).toContain('Đẩy thời gian thực');
    expect(page).toContain('sm:grid-cols-3');
  });

  it('đầu trắng + 3 component thông báo giữ nguyên thứ tự/hợp đồng', () => {
    expect(page).toContain('w-full border border-[#D7E6F0] border-t-4 border-t-[#003087] bg-white');
    const center = page.indexOf('<NoticeCenter');
    const realtime = page.indexOf('<NoticeRealtime');
    const send = page.indexOf('<NoticeSendForm');
    expect(center).toBeGreaterThan(-1);
    expect(realtime).toBeGreaterThan(center);
    expect(send).toBeGreaterThan(realtime);
    expect(page.match(/<h1/g)).toHaveLength(1);
  });
});
