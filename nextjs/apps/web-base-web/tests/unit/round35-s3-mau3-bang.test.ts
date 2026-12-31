import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 35 slice S3 web-base-web — áp mẫu 3 cho bảng dữ liệu:
 * `BaseCrudClient` (lưới CRUD dùng chung), `ServerPagedBrowse`
 * (duyệt phân trang máy chủ) và `ChargeFeeBrowse` (nhóm/hạng
 * mục thu phí). Mẫu 3 người dùng đã chọn ở web-base-hosp: trắng
 * trong, nghiêm túc, một màu xanh đậm — bảng trắng full chiều
 * rộng màn hình, đầu bảng xám nhạt #f0f4f5 chữ đậm #1f2a33,
 * kẻ dòng mỏng #e5e9ec, nút chính xanh phẳng #003087 (hover
 * #00215c), nút phụ trắng viền xám #768692 chữ #003087; cấm
 * màu chuyển và huy hiệu/chip nhiều màu (đếm kết quả, trạng
 * thái trang, mã nhóm/mã phiên âm/phạm vi là chữ thường).
 * Chỉ trình bày: giữ nguyên CRUD/phân trang/tìm kiếm/API/
 * data-testid/aria/đích chạm 44px. Không đụng Shell/globals/
 * Login (globals còn nhuộm đầu bảng/nút chính bằng lớp không
 * phân tầng nên hằng mẫu 3 dùng `!` để thắng tại chỗ; khi
 * globals chuyển mẫu 3 thì bỏ `!` vẫn giữ nguyên hiển thị).
 * Quy trình sáu bước: (1) Planning rà ba component + AppTable/
 * AppButton dùng chung + globals chỉ đọc; (2) Review phạm vi
 * đúng 3 file mã + test này; (3) Development như trên;
 * (4) Testing targeted test này; (5) Review diff chỉ đổi
 * class/chữ trình bày, không đổi handler; (6) Publishing:
 * parent merge/push, worker chỉ commit trên nhánh
 * dot-r35-baseweb-s3-tables. Residual trung thực: các khóa cũ
 * khóa kiểu premium ocean/màu chuyển của ba file này
 * (dot3351/dot3358/dot3359/round21-s3…) cần parent/slice cập
 * nhật khóa cập nhật theo mẫu 3 khi merge, ngoài phạm vi slice
 * này; chưa kiểm live trong slice này, web-checker cần xác
 * nhận bảng full chiều rộng, đầu bảng xám nhạt và nút chính
 * #003087 trên web thật desktop + điện thoại.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const fee = read('src/components/ChargeFeeBrowse.tsx');
const all = [crud, browse, fee];

describe('vòng 35 S3 mẫu 3 — bảng dữ liệu web-base-web', () => {
  it('cả ba component không còn màu chuyển, huy hiệu tròn hay token ocean cũ', () => {
    for (const src of all) {
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('bg-[image:');
      expect(src).not.toContain('rounded-full');
      expect(src).not.toContain('var(--his-ocean-');
      expect(src).not.toContain('var(--his-radius-');
      expect(src).not.toContain('var(--his-shadow-');
    }
  });

  it('bảng trắng full chiều rộng, đầu bảng xám nhạt chữ đậm, kẻ dòng mỏng', () => {
    for (const src of all) {
      expect(src).toContain('const mau3TableCls =');
      expect(src).toContain('[&_table]:w-full [&_table]:!bg-white');
      expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
      expect(src).toContain('[&_thead_th]:![background-image:none]');
      expect(src).toContain('[&_thead_th]:!text-[#1f2a33]');
      expect(src).toContain('[&_thead_th]:font-bold');
      expect(src).toContain('[&_tbody_tr]:!bg-white');
      expect(src).toContain('[&_tbody_tr:hover]:!bg-[#f0f4f5]');
      expect(src).toContain('[&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec]');
    }
    // Vòng 70 S2: hai khung duyệt bỏ max-w-full mâu thuẫn,
    // bo nhỏ căn trái; lưới CRUD ngoài phạm vi vòng 70 giữ
    // khung cũ nên khóa riêng, không nới lỏng.
    expect(crud).toContain('w-full max-w-full overflow-x-auto border border-[#d0d7de] bg-white shadow-none');
    expect(crud).toContain('max-w-none bg-white text-[#1f2a33]');
    for (const src of [browse, fee]) {
      expect(src).toContain('w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white text-left shadow-none');
      expect(src).toContain('max-w-none bg-white text-left text-[#1f2a33]');
      expect(src).not.toContain('max-w-full');
    }
    // Lưới CRUD tự dựng bảng: đầu bảng/trang trí đúng mẫu 3 tại chỗ.
    expect(crud).toContain('className={`mt-3 ${mau3TableCls}`}');
    expect(crud).toContain('<table className="min-w-[560px] w-full bg-white text-left text-sm">');
    expect(crud).toContain('<thead className="bg-[#f0f4f5] text-[#1f2a33]">');
    expect(crud).toContain('border-b border-[#d0d7de] bg-[#f0f4f5] px-3 py-3 text-left font-bold text-[#1f2a33]');
    expect(crud).toContain('className="border-t border-[#e5e9ec] bg-white hover:bg-[#f0f4f5]"');
    // Hai khung duyệt dùng AppTable trong khung mẫu 3.
    expect(browse).toContain('className={mau3TableCls}');
    expect(fee).toContain('className={mau3TableCls}');
  });

  it('nút chính xanh phẳng #003087, nút phụ trắng viền xám, đích chạm 44px giữ nguyên', () => {
    expect(crud).toContain('rounded-sm bg-[#003087] px-4 py-2 text-sm font-semibold text-white shadow-none transition hover:bg-[#00215c]');
    expect(crud).toContain('border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087]');
    for (const src of [browse, fee]) {
      // Vòng 54 S1: hằng nút nay mở đầu bằng đích chạm 44px
      // tường minh trước màu mẫu 3, khóa đúng tiền tố hiện hành.
      expect(src).toContain("const mau3PrimaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-[#003087] ![background-image:none] !text-white hover:!bg-[#00215c]");
      expect(src).toContain("const mau3SecondaryBtnCls =\n  'min-h-[44px] min-w-[44px] !bg-white ![background-image:none] !text-[#003087] !border !border-[#768692] hover:!bg-[#f0f4f5]");
      expect(src).toContain('className={mau3PrimaryBtnCls}');
      expect(src).toContain('mau3SecondaryBtnCls');
    }
    // Nút Xem hạng mục đang mở là nút chính, chưa mở là nút phụ.
    expect(fee).toContain('className={active ? mau3PrimaryBtnCls : mau3SecondaryBtnCls}');
    for (const src of all) expect(src).toContain('min-h-[44px]');
  });

  it('đếm kết quả/trạng thái trang/mã/phạm vi là chữ thường, không chip/huy hiệu', () => {
    expect(browse).toContain('data-testid="server-paged-count"');
    expect(fee).toContain('data-testid="charge-category-count"');
    expect(fee).toContain('<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Tra cứu chỉ đọc</span>');
    expect(fee).toContain('<span className="font-mono text-[13px] font-semibold text-[#1f2a33]">{fmt(r.dlCode)}</span>');
    expect(fee).toContain('<span className="font-mono text-[13px] font-semibold text-[#1f2a33]">{fmt(r.py)}</span>');
    expect(fee).toContain('<span className="text-sm text-[#1f2a33]">{mzzybzLabel(r.mzzybz)}</span>');
    expect(crud).toContain('<span role="status" className="text-xs font-medium text-[#425466]">');
  });

  it('giữ nguyên CRUD/phân trang/tìm kiếm/API/data-testid', () => {
    // CRUD: tìm kiếm, thêm/sửa/xóa, lưu biểu mẫu, phân trang.
    expect(crud).toContain('aria-label={`Tìm kiếm trong ${config.title}`}');
    expect(crud).toContain('aria-label={`Thêm mới ${config.title}`}');
    expect(crud).toContain('aria-label={`Lưu ${config.title}`}');
    expect(crud).toContain('aria-label={`Phân trang ${config.title}`}');
    expect(crud).toContain('Tổng {total.toLocaleString');
    // Duyệt phân trang máy chủ: tìm + chuyển trang + xem chi tiết.
    expect(browse).toContain('data-testid="server-paged-browse"');
    expect(browse).toContain('data-testid="server-pagination"');
    expect(browse).toContain('offset: String((pageNum - 1) * pageSize)');
    expect(browse).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
    // Thu phí: tìm nhóm, chọn nhóm, phân trang nhóm + hạng mục.
    expect(fee).toContain('data-testid="charge-fee-browse"');
    expect(fee).toContain('data-testid="charge-category-search"');
    expect(fee).toContain('data-testid="charge-category-pagination"');
    expect(fee).toContain('data-testid="charge-items"');
    expect(fee).toContain("apiPath=\"/api/danh-muc/hang-muc-thu-phi\"");
    expect(fee).toContain('Tìm nhóm thu phí');
  });
});
