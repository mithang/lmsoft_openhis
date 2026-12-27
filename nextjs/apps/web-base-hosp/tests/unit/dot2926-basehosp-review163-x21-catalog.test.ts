import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2926 (review163 slice2b X-21 catalog, base V2.2 14f6c2dd2,
 * respawn dot-2921 bị execution-risk block): sweep r162 đo
 * boundingBox desktop=mobile, 4 route danh mục còn 51 control
 * <44px/viewport: danh-muc-thu-phi 22 (2 ô lọc h38 + 20 link
 * chi tiết h20), danh-muc-thuoc 22 (2 + 20), loai-khang-sinh 3
 * (nút tên nhóm h24/h24/h40), nha-cung-cap-thuoc 4 (1 ô lọc +
 * 3 link). Client riêng từng route, không shared/BaseCrudClient.
 * Senior tự approve (quy trình 6 bước): giữ nhãn/flow/nghiệp vụ,
 * chỉ nâng vùng bấm >=44px (WCAG 2.5.8/Apple HIG, tiền lệ các
 * slice X-21 trước): ô lọc thêm min-h-[44px], link chi tiết +
 * link quay lại inline-flex min-h/min-w 44, nút kháng sinh
 * min-h-[24px] -> min-h-[44px] min-w-[44px].
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const searches = [
  { file: 'src/components/ChargeItemSearch.tsx', filters: 2, testid: 'charge-item-search-detail-link' },
  { file: 'src/components/MedicineSearch.tsx', filters: 2, testid: 'medicine-search-detail-link' },
  { file: 'src/components/SupplierSearch.tsx', filters: 1, testid: 'supplier-search-detail-link' },
];
const details = [
  'src/components/ChargeItemDetail.tsx',
  'src/components/MedicineDetail.tsx',
  'src/components/SupplierDetail.tsx',
];

describe('dot2926 X-21 catalog 44px', () => {
  it('ô lọc của 3 Search đều min-h-[44px], không còn ô lọc h38 trần', () => {
    for (const { file, filters } of searches) {
      const src = read(file);
      const bare = src.match(/className="w-full rounded-md border border-slate-300( bg-white)? px-3 py-2 text-sm/g) ?? [];
      expect(bare, file).toHaveLength(0);
      const raised = src.match(/min-h-\[44px\] w-full rounded-md border border-slate-300/g) ?? [];
      expect(raised.length, file).toBeGreaterThanOrEqual(filters);
    }
  });

  it('link Xem chi tiết inline-flex min-h/min-w 44, giữ testid', () => {
    for (const { file, testid } of searches) {
      const src = read(file);
      expect(src, file).toContain(
        'className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end font-medium text-teal-700 hover:underline"',
      );
      expect(src, file).toContain(`data-testid="${testid}"`);
      expect(src, file).not.toContain('className="font-medium text-teal-700 hover:underline"');
    }
  });

  it('link quay lại ở 3 trang chi tiết inline-flex min-h-[44px]', () => {
    for (const file of details) {
      const src = read(file);
      expect(src, file).toContain(
        'className="inline-flex min-h-[44px] items-center text-sm font-medium text-teal-700 hover:underline"',
      );
      expect(src, file).not.toContain('className="text-sm font-medium text-teal-700 hover:underline"');
    }
  });

  it('nút tên phân loại kháng sinh 44px, không còn min-h-[24px]', () => {
    const src = read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(src).not.toContain('min-h-[24px]');
    expect(src).toContain(
      'className="inline-flex min-h-[44px] min-w-[44px] items-center text-left font-medium text-teal-800 underline"',
    );
  });
});
