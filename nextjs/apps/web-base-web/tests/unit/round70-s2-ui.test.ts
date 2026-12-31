import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 70 S2 web-base-web — giao diện mẫu 3 (trắng trải hết
 * chiều ngang, vạch trái một xanh #003087, đỏ chỉ cho lỗi
 * thật, không gradient/nhiều màu/căn giữa, tiếng Việt có
 * dấu). Quy trình: Planning → Review → Development → Testing
 * → Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review: chọn cặp duyệt chỉ-đọc đối xứng
 * ServerPagedBrowse + ChargeFeeBrowse, khác vòng 69
 * (OrgsClient/SystemAppsClient/TopOrgsClient), không đụng
 * Shell.tsx. Lệch còn sót trên nền f38561ccd: khung bảng còn
 * max-w-full mâu thuẫn với w-full, chưa bo nhỏ/căn trái;
 * khung gốc/biểu mẫu tìm/vùng kết quả/dòng đếm/hàng nút/phân
 * trang chưa khai trắng hết ngang căn trái; biểu mẫu tìm và
 * panel hạng mục còn rounded-none, chưa vạch trái một xanh;
 * hộp gợi ý chọn nhóm còn viền đứt; nút chính/phụ của
 * ChargeFeeBrowse thiếu bo nhỏ/khử bóng như ServerPagedBrowse.
 * Xám #f0f4f5 còn lại đúng chỗ mẫu 3 đã khóa vòng 50/65 (đầu
 * bảng, di chuột nút/dòng, dòng chứa tiêu điểm, nút phân
 * trang biên bị khóa) nên giữ nguyên, không gỡ để tránh lệch
 * các lưới còn lại. Căn giữa còn lại chỉ là nhãn trong nút
 * bấm 44px (justify-center), không phải hộp trạng thái hay
 * cụm nội dung. Hai tệp không có đỏ nào: lỗi thật do
 * Mau3ErrorState dùng chung vẽ, ngoài phạm vi vòng này.
 *
 * Senior tự duyệt: cả cụm về trắng trải hết chiều ngang, căn
 * trái tường minh, vạch trái một xanh #003087 ở biểu mẫu
 * tìm/panel hạng mục/hộp gợi ý, bo nhỏ rounded-sm, không
 * bóng, không viền đứt. Giữ nguyên điều kiện hiện, câu chữ,
 * vai trò, data-testid, đích chạm 44px và toàn bộ logic —
 * chỉ trình bày.
 *
 * Test cũ khóa style cũ đã cập nhật vì chính thay đổi này
 * làm stale (ghi rõ, không nới lỏng khóa): round21 (tiêu đề
 * đầu mục, panel/hộp gợi ý hết viền đứt), round35 + round36
 * (khung bảng/khung gốc hai khung duyệt bỏ max-w-full, lưới
 * điều kiện trắng hết ngang; BaseCrudClient ngoài phạm vi
 * giữ khóa cũ riêng), round60 (hộp gợi ý hết viền đứt),
 * round67 (vùng kết quả trắng hết ngang căn trái).
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất; trạng thái tải/lỗi/rỗng
 * trong bảng do Mau3States/AppTable dùng chung vẽ, ngoài
 * hai tệp được giao nên không sửa tại đây.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const server = strip(read('src/components/ServerPagedBrowse.tsx'));
const charge = strip(read('src/components/ChargeFeeBrowse.tsx'));
const both = [server, charge];

describe('vòng 70 S2 — ServerPagedBrowse/ChargeFeeBrowse trắng hết ngang mẫu 3', () => {
  it('khung gốc và vùng kết quả trắng hết ngang căn trái', () => {
    expect(server).toContain(
      '<div className="his-crud mt-4 w-full min-w-0 max-w-none bg-white text-left text-[#1f2a33]" data-testid="server-paged-browse">',
    );
    expect(charge).toContain(
      '<div className="his-crud mt-4 w-full min-w-0 max-w-none bg-white text-left text-[#1f2a33]" data-testid="charge-fee-browse">',
    );
    expect(server).toContain(
      'className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2',
    );
    expect(charge).toContain(
      'className="mt-4 w-full min-w-0 max-w-none bg-white text-left focus:outline-2',
    );
    for (const src of both) expect(src).not.toContain('max-w-full');
  });

  it('biểu mẫu tìm vạch trái một xanh, bo nhỏ, trắng hết ngang căn trái', () => {
    expect(server).toContain(
      'className="flex w-full min-w-0 max-w-none flex-col gap-3 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none"',
    );
    expect(charge).toContain(
      'className="mt-3 flex w-full min-w-0 max-w-none flex-col gap-4 rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none"',
    );
    expect(server).toContain(
      '<p className="w-full min-w-0 max-w-none bg-white text-left text-sm leading-relaxed text-[#425466]">',
    );
    expect(server).toContain(
      '<div className="grid w-full min-w-0 max-w-none gap-3 bg-white text-left md:grid-cols-2 xl:grid-cols-3">',
    );
    expect(charge).toContain(
      '<label className="flex w-full min-w-0 max-w-none flex-col gap-1 bg-white text-left text-sm font-medium text-[#1f2a33]">',
    );
    expect(charge).toContain(
      'className="w-full min-w-0 max-w-none bg-white text-left text-xs font-normal leading-relaxed text-[#425466]"',
    );
  });

  it('dòng đếm, hàng nút và phân trang trắng hết ngang căn trái', () => {
    expect(server).toContain(
      'className="mb-2 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words bg-white py-2 text-left text-sm font-semibold tabular-nums text-[#1f2a33]',
    );
    expect(charge).toContain(
      'className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center break-words bg-white py-2 text-left text-sm font-semibold tabular-nums text-[#1f2a33] [overflow-wrap:anywhere]',
    );
    expect(server).toContain(
      '<div className="w-full min-w-0 max-w-none bg-white text-left">',
    );
    expect(charge).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-wrap gap-2 bg-white text-left">',
    );
    for (const src of both) {
      expect(src).toContain(
        'className="mt-3 flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 bg-white text-left"',
      );
    }
    expect(server).toContain('data-testid="server-paged-count"');
    expect(charge).toContain('data-testid="charge-category-count"');
  });

  it('khung bảng bỏ max-w-full mâu thuẫn, bo nhỏ, căn trái, giữ xám đầu bảng', () => {
    for (const src of both) {
      expect(src).toContain(
        'his-crud-table his-crud-scroll w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white text-left shadow-none',
      );
      // Xám còn lại đúng chỗ mẫu 3 vòng 50/65: đầu bảng, di
      // chuột dòng, dòng chứa tiêu điểm — không nền xám tĩnh.
      expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
      expect(src).toContain('[&_tbody_tr:hover]:!bg-[#f0f4f5]');
      expect(src).not.toContain('bg-[#f0f4f5] px-');
      expect(src).not.toContain('bg-[#f0f4f5] p-');
    }
  });

  it('panel hạng mục và hộp gợi ý ChargeFeeBrowse vạch trái một xanh, hết viền đứt', () => {
    expect(charge).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d0d7de] bg-white pb-3 text-left">', // vòng 79 S2: chữ phạm vi căn trái dưới tiêu đề
    );
    expect(charge).toContain(
      'className="mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white p-4 text-left shadow-none sm:p-5" data-testid="charge-items"',
    );
    expect(charge).toContain(
      '<h2 ref={panelHeadingRef} tabIndex={-1} className="flex w-full min-w-0 max-w-none flex-wrap items-center gap-2 rounded-sm bg-white text-left text-lg font-semibold text-[#1f2a33]',
    );
    expect(charge).toContain(
      '<p className="mt-1 w-full min-w-0 max-w-none bg-white text-left text-sm text-[#425466]">',
    );
    expect(charge).toContain(
      '<p role="status" className="mt-6 flex min-h-[44px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-medium text-[#003087] shadow-none">',
    );
    expect(charge).not.toContain('border-dashed');
  });

  it('nút chính/phụ ChargeFeeBrowse bo nhỏ khử bóng như ServerPagedBrowse', () => {
    for (const src of both) {
      expect(src).toContain(
        "focus-visible:forced-colors:outline-[Highlight] !rounded-sm shadow-none';",
      );
      // Một xanh duy nhất cho nút chính, hover xanh đậm cùng họ.
      expect(src).toContain('!bg-[#003087]');
      expect(src).toContain('hover:!bg-[#00215c]');
    }
    expect(charge).toContain('focus-visible:forced-colors:outline-[Highlight] shadow-none"');
  });

  it('cả cụm không gradient/đa sắc/căn giữa hộp/nền xám phủ khối/đỏ trang trí', () => {
    for (const rel of [
      'src/components/ServerPagedBrowse.tsx',
      'src/components/ChargeFeeBrowse.tsx',
    ]) {
      const code = strip(read(rel));
      expect(code, rel).not.toMatch(/gradient/i);
      expect(code, rel).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime|red)-\d/,
      );
      expect(code, rel).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(code, rel).not.toContain('text-center');
      expect(code, rel).not.toContain('mx-auto');
      expect(code, rel).not.toContain('border-dashed');
      expect(code, rel).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(code, rel).not.toContain('rounded-none border border-[#d0d7de] bg-white p-');
    }
  });
});
