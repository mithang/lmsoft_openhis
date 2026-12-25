import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2718 (review131 X-21, slice4): ChargeItemSearch /
 * MedicineSearch / MaterialSearch / SupplierSearch — họ tra cứu
 * danh mục chưa phủ sau dot-2712 (Catalog/Orgs/SystemApps/Users)
 * và dot-2705 (OrganizeLookup/Combination/Gzyb).
 * Khuyết tật gốc: 4 component đã có form role="search", nhãn đếm
 * aria-live kèm trang/tổng trang (dot-2694) và section danh sách,
 * nhưng vùng kết quả (board) không id/không landmark nên nút
 * "Tìm kiếm" + "Trang trước/sau" không aria-controls tới đích;
 * cả 3 nút đều disabled={loading...} nên mỗi lần tìm/đổi trang
 * nút đang focus bị disable và focus rơi về BODY, không trả lại —
 * người dùng bàn phím/screen reader mất vị trí sau mỗi lần lọc.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG (aria-controls tới vùng
 * kết quả luôn mounted, landmark region có nhãn), GOV.UK/NHS
 * persistent announcer (giữ nguyên nhãn đếm aria-live dot-2694,
 * không thêm announcer trùng), tiền lệ portal dot-2658/2664/
 * 2698/2705/2712. Senior UI/UX tự approve (quy trình 6 bước):
 * board thành region tabIndex={-1} có id ổn định; submit +
 * prev/next aria-controls tới board; focus CHỈ trả về board khi
 * đã rơi về BODY sau khi tải xong (pendingFocusRef, không cướp
 * focus nếu người dùng đã tab đi nơi khác, không focus lúc tải
 * đầu); không aria-expanded giả cho nút submit/phân trang.
 * Không đổi nhãn/flow/nghiệp vụ/API/payload. X-21 giữ PARTIAL,
 * ma trận 423/461 không tự promote (chưa live-check).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const FAMILIES = [
  {
    file: 'src/components/ChargeItemSearch.tsx',
    boardId: 'charge-item-search-results',
    boardLabel: 'Kết quả tra cứu hạng mục thu phí',
    countTestId: 'charge-item-search-count',
  },
  {
    file: 'src/components/MedicineSearch.tsx',
    boardId: 'medicine-search-results',
    boardLabel: 'Kết quả tra cứu thuốc',
    countTestId: 'medicine-search-count',
  },
  {
    file: 'src/components/MaterialSearch.tsx',
    boardId: 'material-search-results',
    boardLabel: 'Kết quả tra cứu vật tư',
    countTestId: 'material-search-count',
  },
  {
    file: 'src/components/SupplierSearch.tsx',
    boardId: 'supplier-search-results',
    boardLabel: 'Kết quả tra cứu nhà cung cấp',
    countTestId: 'supplier-search-count',
  },
] as const;

describe('dot-2718 X-21 search-results landmark/controls/focus-return', () => {
  for (const fam of FAMILIES) {
    describe(fam.file, () => {
      const src = () => read(fam.file);

      it('board kết quả là region landmark có id + tabIndex -1 + ref', () => {
        const s = src();
        expect(s).toContain(`id="${fam.boardId}"`);
        expect(s).toContain('role="region"');
        expect(s).toContain(`aria-label="${fam.boardLabel}"`);
        expect(s).toContain('tabIndex={-1}');
        expect(s).toContain('ref={resultsRef}');
      });

      it('submit + Trang trước/sau aria-controls tới board (3 nút)', () => {
        const s = src();
        const controls = s.match(
          new RegExp(`aria-controls="${fam.boardId}"`, 'g'),
        );
        expect(controls).toHaveLength(3);
        // Không aria-expanded giả cho submit/phân trang.
        expect(s).not.toContain('aria-expanded');
      });

      it('focus-return: pending khi tìm/đổi trang, chỉ trả khi rơi BODY', () => {
        const s = src();
        expect(s).toContain('const resultsRef = useRef<HTMLDivElement>(null)');
        expect(s).toContain('const pendingFocusRef = useRef(false)');
        // Đặt pending ở cả onSearch và gotoPage.
        const sets = s.match(/pendingFocusRef\.current = true/g);
        expect(sets).toHaveLength(2);
        // Effect sau tải: chỉ focus khi activeElement đã về BODY.
        expect(s).toContain('document.activeElement === document.body');
        expect(s).toContain('resultsRef.current?.focus()');
        expect(s).toContain('pendingFocusRef.current = false');
      });

      it('giữ nguyên announcer đếm aria-live dot-2694 (không trùng live)', () => {
        const s = src();
        expect(s).toContain(`data-testid="${fam.countTestId}"`);
        expect(s).toContain('aria-live="polite"');
        expect(s).toContain('pagedCountStateLabel');
      });
    });
  }
});
