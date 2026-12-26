import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { pagedCountStateLabel } from '@/lib/pagination';

/**
 * dot-2830 (review149 X-36, slice6): nhãn đếm/data-counts họ
 * còn lại trong components sau panel phụ BaseCrudClient 5/5
 * (dot-2793). Kiểm kê components/*.tsx tại base 11d271016:
 * 12 file đã có pagedCountStateLabel; họ danh sách còn sót
 * không nhãn Tổng bền vững là ItemsDataByType (cây loại từ
 * điển: chỉ sr-only "N loại khớp từ khóa" khi đã tải + có
 * nút, loading/lỗi/rỗng thật không nhãn đếm, lọc không hiện
 * tổng gốc) và BaseDot160Tools/ChargeItemYbblForm (bảng tỉ
 * lệ BHYT: không nhãn đếm nào, chưa tải/đang tải/lỗi/rỗng
 * thật chỉ phân biệt qua notice/banner, lỗi lưu/validate
 * dùng chung state error với lỗi tải). StaffExportForm đã
 * có "Đã chọn N/M cột" role=status nên không đụng.
 *
 * Senior tự approve (mẫu Catalog/Orgs dot-2709/2722 +
 * pagedCountStateLabel dot-2687): một dòng đếm bền vững
 * phía trên mọi branch, showPage:false; loading/lỗi thắng
 * tổng cũ ("chưa xác định", không Tổng 0 giả), rỗng thật
 * mới Tổng 0 cạnh câu rỗng nguyên văn; lọc hiện
 * "Tổng số: khớp / tổng" + hậu tố từ khóa. Ybbl tách
 * loadingRows/loadError khỏi busy/error dùng chung để lỗi
 * lưu/validate không biến tổng đã tải thành chưa xác định
 * và đang lưu không hiện "Đang tải". Không đổi payload/
 * nghiệp vụ/câu rỗng. X-36 giữ PARTIAL: đối chiếu live
 * count DB + desktop/mobile thuộc web-checker sau merge.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot2830 X-36 nhãn đếm ItemsDataByType + Ybbl', () => {
  it('helper 3 trạng thái không bịa Tổng 0', () => {
    const base = { total: null, unit: 'loại từ điển', page: 1, totalPages: null, showPage: false };
    expect(pagedCountStateLabel({ ...base, loading: true, error: '' })).toBe(
      'Đang tải — chưa xác định tổng số loại từ điển',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: 'x' })).toBe(
      'Không tải được dữ liệu — chưa xác định tổng số loại từ điển',
    );
    expect(pagedCountStateLabel({ ...base, loading: false, error: '', total: 0 })).toBe(
      'Tổng 0 loại từ điển',
    );
  });

  it('ItemsDataByType: nhãn bền vững trên mọi branch + lọc khớp/tổng', () => {
    const src = read('src/components/ItemsDataByType.tsx');
    expect(src).toContain("import { pagedCountStateLabel } from '@/lib/pagination';");
    expect(src).toContain('data-testid="items-type-count"');
    expect(src).toContain('loading,');
    expect(src).toContain('error,');
    expect(src).toContain('total: nodes.length,');
    expect(src).toContain("unit: 'loại từ điển',");
    expect(src).toContain('showPage: false,');
    // Lọc: khớp/tổng + hậu tố từ khóa như Catalog/Orgs.
    expect(src).toContain('Tổng số: ${visible.length} / ${nodes.length} loại từ điển');
    expect(src).toContain('khớp từ khóa');
    // Nhãn đứng trước branch loading/lỗi/rỗng (bền vững).
    expect(src.indexOf('items-type-count')).toBeLessThan(src.indexOf('Đang tải cây loại từ điển'));
    // Câu rỗng/lọc-rỗng nguyên văn giữ.
    expect(src).toContain('Chưa có loại từ điển nào trong hệ thống gốc.');
    expect(src).toContain('Không có loại từ điển khớp từ khóa.');
  });

  it('ChargeItemYbblForm: nhãn bền vững, tách lỗi/loading tải khỏi lưu', () => {
    const src = read('src/components/BaseDot160Tools.tsx');
    expect(src).toContain("import { pagedCountStateLabel } from '@/lib/pagination';");
    expect(src).toContain('data-testid="ybbl-count"');
    expect(src).toContain('loading: loadingRows,');
    expect(src).toContain('error: loadError,');
    expect(src).toContain('total: loaded ? rows.length : null,');
    expect(src).toContain("unit: 'dòng tỉ lệ BHYT',");
    expect(src).toContain('showPage: false,');
    // load() đặt/xóa trạng thái tải riêng; lỗi tải ghi loadError.
    expect(src).toContain('setLoadingRows(true)');
    expect(src).toContain('setLoadingRows(false)');
    expect(src).toContain('setLoadError(');
    // Nhãn trước bảng; notice rỗng thật nguyên văn giữ.
    expect(src.indexOf('ybbl-count')).toBeLessThan(src.indexOf('Bảng tỉ lệ BHYT theo tính chất (cuộn ngang)'));
    expect(src).toContain('chưa có dòng tỉ lệ BHYT theo tính chất (dữ liệu rỗng thật)');
  });
});
