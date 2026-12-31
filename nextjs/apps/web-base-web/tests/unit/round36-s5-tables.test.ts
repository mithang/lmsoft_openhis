import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 36 slice S5 web-base-web — rà lại bảng/form mẫu 3 trên
 * `BaseCrudClient` (lưới CRUD + biểu mẫu dùng chung) và
 * `ServerPagedBrowse` (duyệt phân trang máy chủ). Mẫu 3: bảng
 * trắng full chiều ngang, đầu bảng xám nhạt, viền mỏng, mật độ
 * bệnh viện, không badge/chip nhiều màu, nút chính xanh đậm
 * duy nhất #003087. Defect thật vòng này: (1) globals.css còn
 * nhuộm thanh cuộn + vòng xoay tải màu ocean và phát sáng bóng
 * quanh nút/liên kết khi focus trong bảng; (2) ô dữ liệu qua
 * AppTable dùng chung còn chữ slate, chưa căn giữa dọc; (3) dòng
 * CRUD py-2.5 lệch mật độ py-2 của AppTable; (4) biểu mẫu chỉ
 * 2 cột ở màn rộng nên trường ngắn kéo dài nửa màn hình, ô văn
 * bản dài lại bị bó một cột; (5) thanh lưu dính nền trắng mờ +
 * blur làm chữ bảng dưới xuyên qua; (6) panel chọn liên hệ nền
 * xám trùng màu hover/checked nên mục đã tích không phân biệt
 * được bằng nền; (7) nút AppButton còn bo góc rounded-md lệch
 * rounded-sm của lưới CRUD, ô tìm kiếm duyệt danh mục thiếu
 * cỡ chữ 14px ở màn hình lớn, nút phân trang biên mờ opacity
 * 50% làm chữ xanh nhạt khó đọc. Chỉ trình bày — không đổi
 * logic dữ liệu/ghi/API/aria/data-testid/đích chạm 44px.
 * Quy trình sáu bước: (1) Planning rà hai component + AppTable/
 * AppButton + globals chỉ đọc; (2) Review phạm vi đúng 2 file
 * mã + test này; (3) Development như trên; (4) Testing targeted
 * test này; (5) Review diff chỉ đổi class/chú thích trình bày;
 * (6) Publishing: parent merge/push, worker chỉ commit nhánh
 * dot-r36-baseweb-s5-tables. Residual trung thực: khóa ocean cũ
 * r13-s6 còn kỳ vọng backdrop-blur (đã lệch từ mẫu 3 vòng 35,
 * nay bỏ hẳn blur) cần parent cập nhật khi merge; biểu tượng
 * cảm xúc ở trạng thái tải/rỗng/lỗi nằm trong ui-web dùng chung
 * ngoài phạm vi slice; chưa kiểm live trong slice này,
 * web-checker cần xác nhận desktop + điện thoại.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const browse = read('src/components/ServerPagedBrowse.tsx');
const both = [crud, browse];

describe('vòng 36 S5 mẫu 3 — bảng/form web-base-web', () => {
  it('không còn màu chuyển, huy hiệu tròn hay token ocean trong hai component', () => {
    for (const src of both) {
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('rounded-full');
      expect(src).not.toContain('var(--his-ocean-');
      expect(src).not.toContain('backdrop-blur');
      expect(src).not.toContain('bg-white/95');
    }
  });

  it('bảng trắng full chiều ngang, đầu bảng xám nhạt, viền mỏng, thanh cuộn xám, tắt bóng focus', () => {
    // Vòng 70 S2: khung duyệt bỏ max-w-full mâu thuẫn, bo
    // nhỏ căn trái; lưới CRUD ngoài phạm vi vòng 70 giữ
    // khung cũ nên khóa riêng, không nới lỏng.
    expect(crud).toContain(
      'w-full max-w-full overflow-x-auto border border-[#d0d7de] bg-white shadow-none',
    );
    expect(browse).toContain(
      'w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white text-left shadow-none',
    );
    expect(browse).not.toContain('max-w-full');
    for (const src of both) {
      expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
      expect(src).toContain('[&_tbody_td]:!border-b [&_tbody_td]:!border-[#e5e9ec]');
      expect(src).toContain('![scrollbar-color:#768692_#f0f4f5]');
      expect(src).toContain(
        '[&_.his-crud-spinner]:![border-color:#003087_#d0d7de_#d0d7de]',
      );
      expect(src).toContain('[&_tbody_td]:!text-[#1f2a33] [&_tbody_td]:align-middle');
      expect(src).toContain('[&_button:focus-visible]:!shadow-none');
      expect(src).toContain('[&_a:focus-visible]:!shadow-none');
    }
    expect(crud).toContain('max-w-none bg-white text-[#1f2a33]');
    expect(browse).toContain('max-w-none bg-white text-left text-[#1f2a33]');
  });

  it('lưới CRUD: mật độ dòng py-2, biểu mẫu 3 cột màn rộng, văn bản dài trải hết hàng, thanh lưu trắng đặc', () => {
    expect(crud).toContain(
      'max-w-[240px] break-words px-3 py-2 align-middle text-[#1f2a33]',
    );
    expect(crud).toContain('<td className="whitespace-nowrap px-3 py-2 align-middle">');
    expect(crud).not.toContain('py-2.5');
    expect(crud).toContain(
      '<div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">',
    );
    expect(crud).toContain(
      "f.type === 'textarea' ? ' sm:col-span-2 lg:col-span-3' : ''",
    );
    expect(crud).toContain(
      'border-t border-[#d0d7de] bg-white px-4 py-3 shadow-none',
    );
    // Panel chọn liên hệ: nền trắng, mục đã tích nền xám nhạt + chữ đậm.
    expect(crud).toContain('border border-[#d0d7de] bg-white p-1');
    expect(crud).toContain('sm:grid-cols-2 lg:grid-cols-3');
    expect(crud).toContain('has-[:checked]:bg-[#f0f4f5] has-[:checked]:font-semibold');
  });

  it('duyệt danh mục: nút bo góc nhỏ, ô tìm 14px màn lớn, phân trang biên không mờ opacity', () => {
    expect(browse).toContain('!bg-[#003087] ![background-image:none] !text-white');
    expect(browse).toContain('!rounded-sm shadow-none');
    // Vòng 70 S2: lưới điều kiện trắng hết ngang căn trái.
    expect(browse).toContain('<div className="grid w-full min-w-0 max-w-none gap-3 bg-white text-left md:grid-cols-2 xl:grid-cols-3">');
    expect(browse.split('placeholder:text-[#425466] shadow-none sm:text-sm')).toHaveLength(3);
    expect(browse).not.toContain('aria-disabled:opacity-50');
    expect(browse).toContain(
      'aria-disabled:!border-[#d0d7de] aria-disabled:!bg-[#f0f4f5] aria-disabled:!text-[#425466]',
    );
    // Liên kết Xem là nút phụ trắng viền xám, cùng cỡ đệm lưới CRUD.
    expect(browse).toContain(
      'rounded-sm border border-[#768692] bg-white px-3 py-2 text-sm font-medium text-[#003087]',
    );
  });

  it('giữ nguyên logic dữ liệu/ghi, aria, data-testid và đích chạm 44px', () => {
    expect(crud).toContain('aria-label={`Lưu ${config.title}`}');
    expect(crud).toContain('aria-label={`Phân trang ${config.title}`}');
    expect(crud).toContain('onClick={() => void submitForm()}');
    expect(browse).toContain('data-testid="server-paged-browse"');
    expect(browse).toContain('data-testid="server-pagination"');
    expect(browse).toContain('offset: String((pageNum - 1) * pageSize)');
    for (const src of both) expect(src).toContain('min-h-[44px]');
  });
});
