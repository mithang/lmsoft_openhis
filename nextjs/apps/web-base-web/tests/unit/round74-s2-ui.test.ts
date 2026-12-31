import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 74 S2 web-base-web — giao diện mẫu 3 trong các
 * component (thanh trên xanh đậm #003087, menu ngang, không
 * thanh bên, trắng nghiêm túc, một xanh, nội dung hết chiều
 * ngang, không gradient/nhiều màu/bóng nặng/bo lớn, đỏ chỉ
 * lỗi thật, tiếng Việt đủ dấu). Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: chỉ sửa component chưa đạt mẫu 3 trong
 * src/components (không Shell.tsx/globals.css/src/app/lib).
 * Quét trên nền f4aed0f63: nền xám Tailwind 0, mx-auto 0,
 * màu ngoài một xanh 0 (xám #f0f4f5 còn đúng chỗ hover/đầu
 * bảng/vô hiệu/chỉ đọc — giữ nguyên). Lệch còn sót:
 * (1) hộp rỗng viền đứt ở ClientsDataPanel ×3 và
 * DiagnoseLookup ×1; (2) ô đang tải BaseCrudClient và liên
 * kết đăng nhập chung LoginForm còn text-center, dòng phân
 * cách "Hoặc…" căn giữa bằng hai vạch hai bên; (3) chip co
 * cụm: huy hiệu phạm vi + hai chip chú giải VisitNumChart,
 * chip "Có thay đổi chưa lưu" BaseDot160Tools.
 *
 * Senior tự duyệt: mọi mục về hàng/hộp trắng hết ngang, căn
 * trái, viền liền mỏng + vạch trái một xanh #003087 (chú
 * giải nội trú giữ vạch trái xám #768692 để phân biệt chuỗi
 * dữ liệu như thẻ tổng ngay trên, kèm chữ "nét đứt"), đích
 * chạm 44px. Nét đứt duy nhất còn lại là mẫu nét của chuỗi
 * nội trú trong chú giải/thẻ tổng VisitNumChart (phân biệt
 * dữ liệu, có nhãn chữ đi kèm) — không phải viền hộp. Thẻ
 * đăng nhập/hộp thoại max-w-md, nhãn eyebrow và chữ trạng
 * thái phân trang inline-flex hợp lệ giữ nguyên. Đỏ giữ
 * nguyên đúng chỗ lỗi/thao tác nguy hiểm thật. Giữ nguyên
 * câu chữ, nhãn aria, route, logic — chỉ trình bày.
 * Test cũ khóa style của đúng các tệp này đã cập nhật vì
 * chính thay đổi làm stale: dot-r26, dot3412, round58
 * (hộp rỗng viền đứt), round53-s4 (chip phạm vi biểu đồ),
 * round67 (hàng chú giải), round48 (ô đang tải căn giữa).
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
  clients: 'src/components/ClientsDataPanel.tsx',
  diag: 'src/components/DiagnoseLookup.tsx',
  crud: 'src/components/BaseCrudClient.tsx',
  login: 'src/components/LoginForm.tsx',
  chart: 'src/components/VisitNumChart.tsx',
  dot160: 'src/components/BaseDot160Tools.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

const EMPTY =
  'flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none';

describe('vòng 74 S2 — component mẫu 3, hết viền đứt/căn giữa/chip co cụm', () => {
  it('hộp rỗng ClientsDataPanel/DiagnoseLookup viền liền trắng hết ngang căn trái', () => {
    expect(code.clients.split(`role="status" className="mt-2 ${EMPTY}">`).length - 1).toBe(2);
    expect(code.clients).toContain(
      'role="status" className="m-3 flex min-h-[72px] min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(code.diag).toContain(
      'data-testid="chan-doan-empty" role="status" className="flex min-h-[72px] w-full min-w-0 max-w-none flex-col items-start justify-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(code.clients).toContain('Chưa có cơ sở cấp cao nhất nào.');
    expect(code.clients).toContain('Loại này chưa có mục nào.');
    expect(code.diag).toContain('Không tìm thấy chẩn đoán nào khớp điều kiện tìm kiếm.');
  });

  it('BaseCrudClient ô đang tải và LoginForm liên kết SSO căn trái hết ngang', () => {
    expect(code.crud).toContain(
      '<td className="bg-white px-3 py-6 text-left text-sm text-[#425466]" colSpan={columns.length + 1}><span role="status" aria-live="polite">',
    );
    expect(code.crud).toContain('Đang tải dữ liệu thật…');
    expect(code.login).toContain(
      'className="flex min-h-[48px] min-w-[44px] w-full max-w-none items-center justify-start gap-1.5 break-words rounded-sm border border-[#003087] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#003087] shadow-none hover:bg-[#F0F4F5] hover:text-[#003087]',
    );
    expect(code.login).toContain('Mở trang đăng nhập chung');
    // Dòng phân cách hết căn giữa hai vạch, về hàng căn trái vạch xanh.
    expect(code.login).toContain(
      '<p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center border-l-4 border-l-[#003087] bg-white pl-3 text-left text-sm font-medium text-[#5A6B76] forced-colors:border-l-[Highlight]">', // vòng 79 S3
    );
    expect(code.login).toContain('Hoặc đăng nhập ở cổng đăng nhập chung');
    expect(code.login).not.toContain('h-px flex-1');
  });

  it('VisitNumChart huy hiệu phạm vi + chú giải hết chip, thành hàng trắng hết ngang', () => {
    expect(code.chart).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left text-xs font-bold text-[#003087] shadow-none forced-colors:border-l-[Highlight]">', // vòng 78 S3
    );
    expect(code.chart).toContain('Theo tài khoản đăng nhập');
    expect(code.chart).toContain(
      '<p className="mt-2 flex w-full min-w-0 max-w-none flex-col gap-2 bg-white text-left text-sm font-semibold text-[#003087]">',
    );
    expect(code.chart).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[Highlight]">', // vòng 78 S3
    );
    expect(code.chart).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#768692] bg-white px-3 py-1 text-left shadow-none forced-colors:border-l-[GrayText]">', // vòng 78 S3
    );
    expect(code.chart).toContain('Ngoại trú — nét liền');
    expect(code.chart).toContain('Nội trú — nét đứt');
    // Nét đứt chỉ còn là mẫu nét chuỗi nội trú (thẻ tổng + chú giải).
    expect(
      code.chart.split('border-t-[3px] border-dashed border-[#768692]').length - 1,
    ).toBe(2);
  });

  it('BaseDot160Tools chip chưa lưu thành hàng trắng hết ngang căn trái', () => {
    expect(code.dot160).toContain('<div className="flex flex-wrap items-end gap-2">');
    expect(code.dot160).toContain(
      '<span role="status" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-3 py-1 text-left text-sm font-semibold text-[#212b32] shadow-none">',
    );
    expect(code.dot160).toContain('Có thay đổi chưa lưu');
  });

  it('toàn bộ component (trừ Shell) hết text-center, viền đứt hộp, nền xám, đa sắc', () => {
    const dir = join(process.cwd(), 'src/components');
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.tsx') || name === 'Shell.tsx') continue;
      const src = strip(readFileSync(join(dir, name), 'utf8'));
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      if (name === 'VisitNumChart.tsx') {
        // Chỉ mẫu nét chuỗi nội trú, không viền hộp đứt nào khác.
        expect(
          src.replaceAll('border-t-[3px] border-dashed border-[#768692]', ''),
          name,
        ).not.toContain('border-dashed');
      } else {
        expect(src, name).not.toContain('border-dashed');
      }
    }
  });
});
