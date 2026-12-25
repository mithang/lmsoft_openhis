import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountLabel } from '@/lib/pagination';

/**
 * dot-2644 (review115 X-36 data-counts, slice3): ma trận
 * docs/data-counts-matrix.md (dot-2608) ghi rõ giới hạn lớp A1 —
 * lỗi tải (vd 502 vendor Registor/SysChargeClassification/Project)
 * BaseCrud đặt total=0 nên nhãn "Tổng 0" không phân biệt rỗng thật
 * với lỗi, và trạng thái đầu/đang tải cũng hiện Tổng 0 trang 1/1
 * như danh mục rỗng đã chứng minh. Audit code tại base 953686320:
 * cùng defect ở 4 lưới chính của ma trận 66 dòng — BaseCrudClient
 * (54 chỗ gọi listAction), RoleClient, GzybCatalogueClient,
 * CombinationClient (12 paged client riêng): init total/records=0,
 * catch setTotal(0)/setRecords(0)/setSysTotal(0), dòng rỗng
 * "Chưa có dữ liệu."/"Chưa có vai trò nào."/"Không có dữ liệu danh
 * mục." hiện cả khi lỗi tải.
 *
 * Nghiên cứu app tương tự + senior tự approve: mẫu NHS/GOV.UK +
 * DataTables server-side — trạng thái lỗi/chưa tải phải khác trạng
 * thái rỗng đã xác nhận; số đếm chưa biết hiển thị "chưa xác định",
 * không bịa 0. Thiết kế: total/records/sysTotal là number|null
 * (null = chưa biết: đầu/đang tải/lỗi), helper dùng chung
 * pagedCountLabel trong lib/pagination, dòng rỗng phân biệt lỗi.
 * Rỗng thật records=0 giữ nguyên "Tổng 0". Không đổi payload,
 * nghiệp vụ, phân trang; X-36 giữ PARTIAL (đối chiếu live từng
 * danh mục + danh mục 0 dòng demo là residual, không tự promote).
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2644 review115 X-36 nhãn đếm chưa biết khác rỗng thật', () => {
  it('pagedCountLabel: null/hỏng = chưa xác định, 0 thật giữ Tổng 0', () => {
    expect(pagedCountLabel(null, 'bản ghi', 1, null)).toBe(
      'Chưa xác định tổng số bản ghi — trang 1/—',
    );
    expect(pagedCountLabel(0, 'bản ghi', 1, 1)).toBe('Tổng 0 bản ghi — trang 1/1');
    expect(pagedCountLabel(48, 'bản ghi', 1, 3)).toBe('Tổng 48 bản ghi — trang 1/3');
    expect(pagedCountLabel(8, 'vai trò', 1, 1, ', ')).toBe('Tổng 8 vai trò, trang 1/1');
    expect(pagedCountLabel(11, 'bản ghi', 1, 1, ' · ', 'Trang')).toBe(
      'Tổng 11 bản ghi · Trang 1/1',
    );
    // Số hỏng không thành tổng bịa.
    for (const bad of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(pagedCountLabel(bad, 'bản ghi', 2, 5)).toBe(
        'Chưa xác định tổng số bản ghi — trang 2/—',
      );
    }
  });

  it('BaseCrudClient (54 listAction): total null đầu/lỗi, rỗng phân biệt lỗi', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('useState<number | null>(null)');
    expect(src).not.toContain('setTotal(0)');
    expect(src).toContain('setTotal(null)');
    expect(src).toContain("{pagedCountLabel(total, 'bản ghi', page, total === null ? null : totalPages)}");
    expect(src).toContain('chưa xác định được danh mục có rỗng hay không');
    expect(src).toContain('Chưa có dữ liệu.');
  });

  it('Role/Gzyb/Combination: không set total/records/sysTotal = 0 khi lỗi', () => {
    const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
    expect(role).toContain('useState<number | null>(null)');
    expect(role).not.toContain('setTotal(0)');
    expect(role).toContain('setTotal(null)');
    expect(role).toContain("pagedCountLabel(total, 'vai trò', page, total === null ? null : totalPages, ', ')");
    expect(role).toContain('chưa xác định được danh sách có rỗng hay không');

    const gzyb = read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx');
    expect(gzyb).toContain('useState<number | null>(null)');
    expect(gzyb).not.toContain('setRecords(0)');
    expect(gzyb).toContain('setRecords(null)');
    expect(gzyb).toContain("pagedCountLabel(records, 'bản ghi', page, records === null ? null : totalPages)");
    expect(gzyb).toContain('chưa xác định được danh mục có rỗng hay không');

    const comb = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(comb).toContain('useState<number | null>(null)');
    expect(comb).not.toContain('setSysTotal(0)');
    expect(comb).toContain('setSysTotal(null)');
    expect(comb).toContain(
      "pagedCountLabel(sysTotal, 'bản ghi', sysPage, sysTotal === null ? null : totalPages, ' · ', 'Trang')",
    );
  });

  it('ma trận data-counts ghi cập nhật dot-2644 + X-36 giữ PARTIAL', () => {
    const matrix = read('docs/data-counts-matrix.md');
    expect(matrix).toContain('dot-2644');
    expect(matrix).toContain('Chưa xác định tổng số');
    expect(matrix).toContain('X-36 giữ PARTIAL');
    expect(matrix).not.toContain('X-36 PASS');
  });
});
