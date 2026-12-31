import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 64 slice S3 web-base-web — a11y BaseCrudClient +
 * ClientsDataPanel, đóng residual vòng 63 (hai ô tích
 * BaseCrudClient khóa bằng aria-disabled + opacity-70 chưa có
 * GrayText ở forced-colors như ô tích BaseDot160Tools vòng 62).
 *
 * Khuyết thật rà được:
 * 1. Hai ô tích (panel chọn liên hệ, trường checkbox biểu mẫu)
 *    khi khóa chỉ mờ opacity-70; ở forced-colors trình duyệt
 *    không tự xám aria-disabled như disabled gốc, accent tác
 *    giả #003087 bị ép về màu hệ thống của ô đang dùng được,
 *    nhãn/chữ trạng thái vẫn đen — ô đang khóa trông như dùng
 *    được. Mục đã tích trong panel chỉ phân biệt bằng nền
 *    #f0f4f5 + chữ đậm; nền tác giả bị ép mất ở forced-colors.
 * 2. Hai nút "Tải lại danh sách" chính (hộp lỗi và ô rỗng
 *    load-error) tự gỡ khỏi DOM ngay khi bấm — load() xóa lỗi
 *    và hàng tải thay ô rỗng — nên tiêu điểm bàn phím rơi về
 *    body, tải xong không ai trả tiêu điểm; bốn nút tải lại
 *    phụ (cây loại/cấp cha/danh sách chọn/panel liên hệ) và
 *    ClientsDataPanel đã có pending-focus từ vòng 26/28, riêng
 *    đường tải lại danh sách chính thì chưa.
 * 3. Viền tiêu điểm tác giả #003087 của lớp dùng chung/ô tích
 *    và nút/ô tìm ClientsDataPanel chưa ép về Highlight hệ
 *    thống ở forced-colors như tab dạng bào chế vòng 58.
 *
 * Nay: ô tích khóa lấy accent GrayText + bỏ mờ opacity, nhãn
 * khóa xám GrayText, mục đã tích có viền Highlight trong
 * forced-colors, đích chạm nhãn giữ ≥44px, tên truy cập vẫn
 * bắt đầu bằng chữ hiện trên điều khiển (WCAG 2.5.3), bấm tải
 * lại danh sách ghi ý định chờ — lỗi lại trả tiêu điểm về nút
 * tải lại hộp lỗi, thành công về vùng bảng; chặn chọn loại
 * (requireType) không đặt ý định nên vẫn về ô chọn loại.
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM) hay web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const crud = read('src/components/BaseCrudClient.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');

describe('vòng 64 S3 — hai ô tích BaseCrudClient GrayText khi khóa ở forced-colors', () => {
  it('cả hai ô tích aria-disabled có accent GrayText và bỏ mờ opacity', () => {
    expect(count(crud, 'aria-disabled:forced-colors:accent-[GrayText]')).toBe(2);
    expect(count(crud, 'aria-disabled:forced-colors:opacity-100')).toBe(2);
    expect(crud).toContain('aria-disabled={checkSaving}');
    expect(crud).toContain('aria-disabled={saving || undefined}');
  });

  it('nhãn ô tích panel và khung/chữ trạng thái biểu mẫu xám GrayText khi khóa, đích chạm ≥44px', () => {
    expect(crud).toContain("checkSaving ? 'cursor-not-allowed forced-colors:!text-[GrayText]' : 'cursor-pointer'");
    expect(crud).toContain("saving ? 'cursor-not-allowed forced-colors:!text-[GrayText]' : 'cursor-pointer hover:bg-[#f0f4f5]'");
    expect(crud).toContain('flex min-h-[44px] min-w-[44px]');
    expect(crud).toContain('mt-1 flex min-h-[44px] min-w-[44px]');
  });

  it('mục đã tích trong panel còn dấu hiệu Highlight khi nền tác giả bị ép mất', () => {
    expect(crud).toContain('has-[:checked]:forced-colors:outline-2');
    expect(crud).toContain('has-[:checked]:forced-colors:outline '); // outline-style solid, outline-2 chỉ là độ dày
    expect(crud).toContain('has-[:checked]:forced-colors:outline-[Highlight]');
    expect(crud).toContain('has-[:checked]:bg-[#f0f4f5] has-[:checked]:font-semibold');
  });
});

describe('vòng 64 S3 — tiêu điểm sau bấm Tải lại danh sách chính', () => {
  it('ghi ý định chờ, lỗi lại về nút tải lại hộp lỗi, thành công về vùng bảng', () => {
    expect(crud).toContain('const listRetryRef = useRef<HTMLButtonElement | null>(null);');
    expect(crud).toContain('const pendingListRetryFocusRef = useRef(false);');
    expect(crud).toContain('ref={listRetryRef}');
    expect(count(crud, 'pendingListRetryFocusRef.current = true;')).toBe(4); // hai nút × hai đường tải
    expect(crud).toContain('if (loadFailed) listRetryRef.current?.focus();');
    expect(crud).toContain('else tableRegionRef.current?.focus();');
  });

  it('chỉ đặt ý định khi thật sự tải; chặn chọn loại vẫn về ô chọn loại', () => {
    expect(count(crud, 'else if (requireType()) { pendingListRetryFocusRef.current = true; void load(1, keyword, search); }')).toBe(2);
    expect(crud).toContain('typeSelectRef.current?.focus();');
  });
});

describe('vòng 64 S3 — viền tiêu điểm Highlight ở forced-colors', () => {
  it('lớp dùng chung BaseCrudClient ép viền focus-visible về Highlight', () => {
    // inputCls + btnCls + btnGhostCls + btnDangerCls + hai ô tích;
    // vòng 65 thêm 5 vùng nhận tiêu điểm còn sót (xem round65-s3).
    expect(count(crud, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(11);
    expect(count(crud, 'focus-within:forced-colors:outline-[Highlight]')).toBe(2);
  });

  it('ClientsDataPanel ép viền focus-visible về Highlight ở nút tải lại/xóa và ô tìm', () => {
    // Vòng 65 thêm hộp lỗi, vùng bảng cơ sở, summary (round65-s3).
    expect(count(clients, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
  });
});

describe('vòng 64 S3 — tên truy cập khớp chữ hiện, đích chạm 44px giữ nguyên', () => {
  it('nút tải lại danh sách: chữ hiện là đầu tên truy cập, bận đổi cả hai', () => {
    expect(crud).toContain("aria-label={loading ? `Đang tải lại… — ${config.title}` : `Tải lại danh sách ${config.title}`}");
    expect(crud).toContain("{loading ? 'Đang tải lại…' : 'Tải lại danh sách'}");
    expect(crud).toContain('aria-label={`Tải lại danh sách ${config.title}`}');
    expect(crud).toContain('inline-flex min-h-[44px] min-w-[44px]');
  });

  it('ô tích panel: tên truy cập bắt đầu bằng nhãn hiện; ClientsDataPanel giữ tên/44px/focus chờ', () => {
    expect(crud).toContain('aria-label={`${o.label} (${checkSelectorLabel}');
    expect(clients).toContain("loading ? 'Đang tải… — dữ liệu khởi tạo phía máy khách' : 'Tải lại dữ liệu khởi tạo phía máy khách'");
    expect(clients).toContain("{loading ? 'Đang tải…' : 'Tải lại'}");
    expect(clients).toContain('aria-label="Xóa từ khóa tìm từ điển dùng chung"');
    expect(clients).toContain('pendingReloadFocusRef.current = true;');
    expect(count(clients, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(2);
  });

  it('không tệp nào chứa chữ Hán và chú thích tiếng Việt có dấu của vòng này', () => {
    for (const src of [crud, clients]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src).toContain('Vòng 64 S3 a11y');
    }
  });
});
