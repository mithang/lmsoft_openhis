import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 66 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng nghiêm túc
 * một xanh, nội dung trải hết màn hình, không gradient/thẻ
 * nhiều màu, đỏ chỉ cho lỗi thật). Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: quét component còn nền xám/màu ngoài mẫu 3
 * (trừ Shell.tsx). Xám còn giữ đúng chỗ theo vòng 65: tiêu đề
 * bảng, di chuột, trạng thái vô hiệu/chỉ đọc. Cụm lệch thật
 * còn lại là họ khung panel: dải tiêu đề ClientsDataPanel còn
 * nền xám tĩnh #f0f4f5 phủ ngang, nhãn phân loại của panel đó
 * và hai panel BaseDot160Tools còn chữ tối thay một xanh, các
 * khung panel/biểu mẫu tra cứu chẩn đoán còn bo cũ và chưa
 * khai trải hết chiều ngang.
 *
 * Senior tự duyệt: cả họ về khung trắng trải hết chiều ngang,
 * bo nhỏ, viền xám mảnh, vạch trên 4px một xanh #003087 như
 * khung trang mẫu 3, dải tiêu đề trắng, nhãn phân loại một
 * xanh. Giữ nguyên điều kiện hiện, câu chữ, vai trò,
 * data-testid và toàn bộ logic — chỉ trình bày. Test vòng cũ
 * khóa khung cũ (vòng 26 S3) cập nhật theo chuẩn mới.
 *
 * Residual trung thực: chưa kiểm trực tiếp trên trình duyệt
 * trong slice này — web-checker xác nhận máy tính và điện
 * thoại sau khi parent hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

const panelCls =
  'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-5';
const eyebrowCls =
  'text-xs font-bold uppercase tracking-[0.14em] text-[#003087]';

describe('vòng 66 S2 — khung panel trắng mẫu 3, bỏ dải tiêu đề xám', () => {
  it('ClientsDataPanel: khung + dải tiêu đề trắng full ngang, nhãn một xanh', () => {
    const src = strip(read('src/components/ClientsDataPanel.tsx'));
    expect(src).toContain(
      'className="his-crud relative mt-4 w-full min-w-0 max-w-none overflow-hidden rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white shadow-none"',
    );
    expect(src).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-3 border-b border-[#d8dde0] bg-white px-4 pb-4 pt-5 text-left sm:px-5">', // vòng 79 S2: đầu mục căn trái, nút tải lại dưới tiêu đề
    );
    expect(src).not.toContain('border-b border-[#d8dde0] bg-[#f0f4f5]');
    expect(src).toContain(
      `<p className="${eyebrowCls}">Từ điển · Dữ liệu khởi tạo</p>`,
    );
    expect(src).toContain('data-testid="clients-data-panel"');
    expect(src).toContain('aria-label="Dữ liệu khởi tạo phía máy khách"');
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('BaseDot160Tools: hai panel trắng full ngang, nhãn một xanh, giữ ngữ nghĩa', () => {
    const src = strip(read('src/components/BaseDot160Tools.tsx'));
    expect(src.split(`className="${panelCls}"`).length - 1).toBe(2);
    expect(src).toContain(`<p className="${eyebrowCls}">Danh mục thu phí</p>`);
    expect(src).toContain(
      `<p className="${eyebrowCls}">Quản trị người dùng</p>`,
    );
    expect(src).not.toContain(
      'text-xs font-bold uppercase tracking-[0.14em] text-[#212b32]',
    );
    expect(src).toContain('aria-label="Tỉ lệ BHYT hạng mục phí"');
    expect(src).toContain('aria-label="Xuất Excel nhân viên"');
  });

  it('DiagnoseLookup: biểu mẫu tra cứu trắng full ngang vạch trên một xanh', () => {
    const src = strip(read('src/components/DiagnoseLookup.tsx'));
    expect(src).toContain(
      'className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white p-4 shadow-none sm:p-5"',
    );
    expect(src).toContain('role="search"');
    expect(src).toContain('aria-label="Tìm kiếm chẩn đoán"');
    expect(src).toContain('data-testid="chan-doan-search-input"');
  });

  it('cả họ không gradient, không nền xám tĩnh phủ khung', () => {
    for (const rel of [
      'src/components/ClientsDataPanel.tsx',
      'src/components/BaseDot160Tools.tsx',
      'src/components/DiagnoseLookup.tsx',
    ]) {
      const src = strip(read(rel));
      expect(src).not.toContain('gradient');
      expect(src).not.toContain(
        'mt-6 min-w-0 rounded border border-[#d8dde0] bg-white',
      );
    }
  });
});
