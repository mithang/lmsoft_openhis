import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 78 S2 web-base-web — giao diện mẫu 3 trong
 * src/components (phần còn lại ngoài các tệp S3 a11y thường
 * chạm): thanh trên xanh đậm #003087, menu ngang, không
 * sidebar, trắng nghiêm túc, nội dung full màn hình căn
 * trái, một xanh, đỏ chỉ lỗi/phá hủy thật, đích chạm 44px,
 * tiếng Việt có dấu. Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 57a925cce, component được
 * phép chạm: DetailGroups, Mau3Alert, Mau3States,
 * OceanConfirmDialog, TopOrgsClient): đa sắc/nền xám
 * Tailwind/bóng nặng/bo lớn/viền đứt/căn giữa chữ/mx-auto
 * đều 0; Mau3Alert/TopOrgsClient đã chuẩn (TopOrgsClient
 * không tự khai trình bày). Lệch còn sót:
 * (1) Mau3States hộp lỗi thiếu forced-colors Highlight cho
 * vạch trái đỏ — residual vòng 72 S3 đã ghi trong comment
 * "còn chờ cập nhật guard chuỗi lớp chính xác của vòng 71
 * S2", trong khi hộp tải cùng tệp và Mau3Alert/DetailGroups
 * đều đã có;
 * (2) DetailGroups hai hộp rỗng rounded-none + thiếu
 * max-w-none, lệch rounded-sm + w-full min-w-0 max-w-none
 * của khung nhóm ngay dưới và toàn cổng; đầu nhóm
 * justify-between đẩy số mục sang phải như chip co cụm đã
 * bỏ ở vòng 77 (src/app);
 * (3) OceanConfirmDialog dòng mức độ/tiêu đề/nội dung/gợi ý
 * Esc chưa khai hết ngang căn trái tường minh như các hộp
 * mẫu 3 khác, hàng nút sm:justify-end đẩy nút sang phải.
 *
 * Senior tự duyệt: hộp lỗi thêm Highlight như hộp tải;
 * hộp rỗng DetailGroups về rounded-sm + max-w-none, số mục
 * về hàng căn trái dưới tiêu đề (chữ thường, không hộp);
 * chữ trong hộp thoại hết ngang căn trái, hàng nút căn trái
 * (di động vẫn nút hết ngang, đích chạm 44px giữ nguyên).
 * Giữ nguyên: thẻ hộp thoại max-w-md căn giữa màn hình
 * (hộp thoại xác nhận, không phải nội dung trang), đỏ chỉ
 * thao tác phá hủy/lỗi thật, câu chữ/aria/data-testid/logic.
 * Test cũ stale khóa chuỗi cũ được cập nhật kèm ghi chú:
 * round61-s2 (2 chuỗi hộp rỗng), round67-s2 (đầu nhóm +
 * hộp nhóm rỗng), round71-s2 (hộp lỗi Mau3States),
 * round72-s3 (đếm Highlight 1 → 2), r13-s6 (hàng nút),
 * dot-r27-s2 (rounded-none hộp rỗng). Đỏ sẵn trên nền
 * 57a925cce (stash chứng minh): round60-s2 ×2, round76-s2
 * ×2 — file ngoài phạm vi slice này.
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong
 * slice này, web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const files: Record<string, string> = {
  detail: 'src/components/DetailGroups.tsx',
  alert: 'src/components/Mau3Alert.tsx',
  states: 'src/components/Mau3States.tsx',
  dialog: 'src/components/OceanConfirmDialog.tsx',
  topOrgs: 'src/components/TopOrgsClient.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 78 S2 — component còn lại mẫu 3 trắng hết ngang căn trái', () => {
  it('hộp lỗi Mau3States có Highlight forced-colors như hộp tải', () => {
    expect(code.states).toContain(
      '<div className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-red-800 shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(code.states).toContain('Thử lại');
    expect(code.states).toContain('min-h-[44px] min-w-[44px]');
  });

  it('DetailGroups hộp rỗng rounded-sm hết ngang, số mục căn trái', () => {
    expect(code.detail).toContain(
      '<p role="status" data-testid="detail-groups-empty" className="mt-4 flex min-h-[88px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-6 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(code.detail).toContain(
      '<p role="status" className="mt-3 flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 py-4 text-left text-sm font-semibold leading-6 text-[#003087] shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(code.detail).not.toContain('rounded-none');
    expect(code.detail).not.toContain('justify-between');
    expect(code.detail).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-1 border-b border-[#d8dde0] bg-white pb-3 text-left">',
    );
    expect(code.detail).toContain('mục thông tin');
    expect(code.detail).toContain('Chưa có thông tin chi tiết để hiển thị.');
  });

  it('OceanConfirmDialog chữ hết ngang căn trái, hàng nút căn trái 44px', () => {
    expect(code.dialog).toContain(
      'className={`w-full min-w-0 max-w-none break-words border-l-4 bg-white py-1 pl-3 text-left text-sm font-semibold [overflow-wrap:anywhere] forced-colors:border-l-[Highlight] ${request.danger ? \'border-l-red-700 text-red-800\' : \'border-l-[#003087] text-[#212b32]\'}`}',
    );
    expect(code.dialog).toContain(
      'className="mt-3 w-full min-w-0 max-w-none break-words text-left text-base font-semibold text-[#212b32] [overflow-wrap:anywhere]"',
    );
    expect(code.dialog).toContain(
      'className="mt-2 w-full min-w-0 max-w-none whitespace-pre-line break-words text-left text-sm leading-6 text-[#212b32] [overflow-wrap:anywhere]"',
    );
    expect(code.dialog).toContain(
      '<p className="mt-2 w-full min-w-0 max-w-none break-words text-left text-xs text-[#4c6272] [overflow-wrap:anywhere]">',
    );
    expect(code.dialog).toContain(
      '<div className="mt-4 flex w-full min-w-0 max-w-none flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-start">',
    );
    expect(code.dialog).not.toContain('sm:justify-end');
    expect(code.dialog).toContain('Nhấn phím Esc để hủy bỏ');
    expect(code.dialog).toContain("request.cancelLabel ?? 'Hủy bỏ'");
  });

  it('component được phép chạm hết đa sắc/gradient/bóng nặng/viền đứt/căn giữa', () => {
    for (const [name, src] of Object.entries(code)) {
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('border-dashed');
      expect(src, name).not.toContain('max-w-full');
    }
    // TopOrgsClient không tự khai trình bày, thừa hưởng lưới chung.
    expect(code.topOrgs).not.toContain('className');
    expect(code.topOrgs).toContain('Cơ sở cấp cao nhất');
  });
});
