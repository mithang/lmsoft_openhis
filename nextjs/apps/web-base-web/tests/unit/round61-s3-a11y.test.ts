import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 61 slice S3 web-base-web — a11y forced-colors trong
 * src/components/** (nối tiếp vòng 58 ở src/app).
 *
 * Khuyết thật: điều khiển khóa bằng aria-disabled (không phải
 * disabled gốc, giữ tiêu điểm theo vòng 32/34) trong components
 * chỉ phân biệt trạng thái khóa bằng màu tác giả (#425466 trên
 * #f0f4f5/#e5e9ec). Ở forced-colors (Windows High Contrast) màu
 * tác giả bị ép về màu hệ thống của điều khiển đang dùng được
 * và trình duyệt không tự xám aria-disabled như disabled gốc —
 * người dùng nhìn màn hình không phân biệt được nút/ô đang khóa
 * với đang dùng được, chỉ trình đọc màn hình nghe aria-disabled.
 * globals.css chỉ ép viền tiêu điểm Highlight, không có quy tắc
 * GrayText cho aria-disabled.
 *
 * Nay: bốn lớp dùng chung của BaseCrudClient (ô nhập, nút chính,
 * nút phụ, nút nguy hiểm — phủ mọi lưới CRUD) và bốn nút phân
 * trang biên của ServerPagedBrowse/ChargeFeeBrowse lấy chữ/viền
 * GrayText riêng trong forced-colors; nút phân trang kèm dấu !
 * để thắng lớp khóa !text/!border hiện có (đã kiểm chứng
 * Tailwind 3 sinh đúng lớp xếp chồng này). Giao diện thường,
 * đích chạm 44px, nhãn tiếng Việt có dấu, data-testid và
 * nghiệp vụ giữ nguyên. Guard quét tĩnh, không thay kiểm chứng
 * trình đọc màn hình thật (BLOCKED trong VM) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const chargeFee = read('src/components/ChargeFeeBrowse.tsx');

describe('vòng 61 S3 — lớp dùng chung BaseCrudClient xám hệ thống khi khóa ở forced-colors', () => {
  it('ô nhập và ba lớp nút đều có chữ GrayText khi aria-disabled', () => {
    expect(count(crud, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(4);
    // Ô nhập, nút phụ, nút nguy hiểm có viền nên viền cũng GrayText;
    // nút chính không viền.
    expect(count(crud, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(3);
  });

  it('lớp khóa thường và đích chạm 44px giữ nguyên', () => {
    expect(crud).toContain('aria-disabled:bg-[#e5e9ec] aria-disabled:text-[#425466]');
    expect(crud).toContain('aria-disabled:border-red-200');
    expect(count(crud, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(3);
    expect(crud).toContain('min-h-[44px] w-full min-w-0');
  });
});

describe('vòng 61 S3 — nút phân trang biên GrayText ở forced-colors', () => {
  it('ServerPagedBrowse: cả hai nút biên thắng lớp khóa !text/!border', () => {
    expect(count(serverPaged, 'aria-disabled:forced-colors:!text-[GrayText]')).toBe(2);
    expect(count(serverPaged, 'aria-disabled:forced-colors:!border-[GrayText]')).toBe(2);
    expect(count(serverPaged, 'aria-disabled:!text-[#425466]')).toBe(2);
    expect(serverPaged).toContain('aria-disabled={page <= 1}');
    expect(serverPaged).toContain('aria-disabled={page >= totalPages}');
  });

  it('ChargeFeeBrowse: cả hai nút biên thắng lớp khóa !text/!border', () => {
    expect(count(chargeFee, 'aria-disabled:forced-colors:!text-[GrayText]')).toBe(2);
    expect(count(chargeFee, 'aria-disabled:forced-colors:!border-[GrayText]')).toBe(2);
    expect(count(chargeFee, 'aria-disabled:!text-[#425466]')).toBe(2);
    expect(chargeFee).toContain('aria-disabled={catPage <= 1}');
    expect(chargeFee).toContain('aria-disabled={catPage >= totalCatPages}');
    // Nút đang xem hạng mục vẫn phân biệt bằng chữ, không chỉ màu.
    expect(chargeFee).toContain("{active ? 'Đang xem' : 'Xem hạng mục'}");
  });

  it('không tệp đã sửa nào chứa chữ Hán và chú thích tiếng Việt vẫn có dấu', () => {
    for (const src of [crud, serverPaged, chargeFee]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src).toContain('Vòng 61 S3 a11y');
    }
  });
});
