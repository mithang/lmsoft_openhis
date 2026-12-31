import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 76 S2 web-base-web — giao diện mẫu 3 trong
 * src/components (thanh trên xanh đậm #003087, menu ngang,
 * không thanh bên, trắng nghiêm túc, một xanh, nội dung hết
 * chiều ngang, không gradient/chip nhiều màu/viền đứt/căn
 * giữa co cụm, đỏ chỉ lỗi thật, đích chạm 44px, tiếng Việt
 * đủ dấu). Quy trình: Planning → Review → Development →
 * Testing → Review → Publishing (chỉ commit branch, không
 * merge/push; Publishing thuộc parent).
 *
 * Planning/Review: chỉ sửa src/components, trừ Shell.tsx
 * (không src/app, không globals.css — slice khác). Quét trên
 * nền 7d97421b2: đa sắc Tailwind/nền xám Tailwind/bóng nặng/
 * bo lớn đều 0; đỏ chỉ ở lỗi thật/hủy/xóa; nền xám #f0f4f5
 * chỉ đầu bảng/hover/vô hiệu đã duyệt. Lệch còn sót:
 * (1) hộp rỗng viền đứt border-dashed ở ClientsDataPanel ×3
 * và DiagnoseLookup ×1; (2) bo góc trần `rounded` (4px) ×46
 * ở 8 tệp lệch rounded-sm (2px) toàn cổng; (3) eyebrow đăng
 * nhập inline-flex text-xs co cụm kèm chấm tròn, không đích
 * chạm 44px; (4) dòng phân cách "Hoặc đăng nhập…" căn giữa
 * hai vạch hai bên và liên kết SSO text-center co cụm —
 * trạng thái vòng 74 S2 đã duyệt nhưng bị mất khi hợp nhất
 * các vòng sau (test round74 còn khóa, code đã lệch);
 * (5) hộp lỗi nhóm ủy quyền thiếu vạch
 * trái đỏ + căn trái như hộp lỗi khác; (6) dòng tổng chẩn
 * đoán max-w-full co cụm thay vì hết ngang.
 *
 * Senior tự duyệt: hộp rỗng về viền liền mỏng + vạch trái một
 * xanh #003087 trên trắng hết ngang căn trái; mọi `rounded`
 * trần về rounded-sm; eyebrow đăng nhập thành hàng trắng hết
 * ngang căn trái vạch trái một xanh, min-h 44px, bỏ chấm tròn
 * trang trí trùng vạch; phân cách căn trái vạch trái một xanh;
 * lỗi nhóm thêm vạch trái đỏ (lỗi thật, kèm chữ); tổng chẩn
 * đoán hết ngang; khôi phục phân cách/SSO căn trái hết
 * ngang theo vòng 74. Test cũ stale do chính thay đổi này
 * đã cập nhật: round74 (forced-colors a11y + chip
 * rounded-sm), dot-r22/r23/r26/r27, dot3355, dot3375,
 * dot3398, round20, round49, round61 (rounded trần).
 * Giữ nguyên: nét đứt mẫu nét nội trú trong
 * chú giải biểu đồ VisitNumChart ×2 (mã hóa dữ liệu, kèm chữ
 * "nét đứt"), vòng xoay chờ Mau3States + chấm phạm vi biểu
 * đồ (rounded-full), nút/liên kết/tab justify-center +
 * text-center ở nút SSO (điều khiển tương tác), dòng trạng
 * thái phân trang không viền, eyebrow trên tiêu đề mục (chữ
 * phân cấp, không hộp/chip), thẻ đăng nhập/hộp thoại
 * max-w-md, đầu bảng/hover/vô hiệu xám #f0f4f5. Giữ nguyên
 * câu chữ, nhãn aria, route, logic — chỉ trình bày.
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong slice
 * này, web-checker xác nhận sau hợp nhất.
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
  diagnose: 'src/components/DiagnoseLookup.tsx',
  login: 'src/components/LoginForm.tsx',
  appOrg: 'src/components/AppOrgAuthClient.tsx',
  chart: 'src/components/VisitNumChart.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('vòng 76 S2 — src/components mẫu 3, hết viền đứt/bo trần/co cụm', () => {
  it('hộp rỗng ClientsDataPanel/DiagnoseLookup viền liền, vạch trái một xanh', () => {
    expect(
      count(
        code.clients,
        'flex min-h-[72px] w-full min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left',
      ),
    ).toBe(2);
    expect(code.clients).toContain(
      'm-3 flex min-h-[72px] min-w-0 max-w-none items-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left',
    );
    expect(code.diagnose).toContain(
      'flex min-h-[72px] w-full min-w-0 max-w-none flex-col items-start justify-center rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 forced-colors:border-l-[Highlight] text-left',
    );
    expect(code.clients).not.toContain('border-dashed');
    expect(code.diagnose).not.toContain('border-dashed');
    // Nét đứt chỉ còn mẫu nét nội trú trong chú giải biểu đồ.
    expect(count(code.chart, 'border-dashed')).toBe(2);
    expect(code.chart).toContain('Tổng nội trú — nét đứt');
  });

  it('eyebrow/phân cách đăng nhập hết co cụm căn giữa, đích chạm 44px', () => {
    expect(code.login).toContain(
      'className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-[0.14em] text-[#003087] shadow-none forced-colors:border-l-[Highlight]"',
    );
    expect(code.login).toContain('Cổng quản trị nội bộ');
    expect(code.login).not.toContain('h-1.5 w-1.5 shrink-0 rounded-full');
    expect(code.login).toContain(
      '<p className="flex min-h-[44px] w-full min-w-0 max-w-none items-center border-l-4 border-l-[#003087] bg-white pl-3 text-left text-sm font-medium text-[#5A6B76] forced-colors:border-l-[Highlight]">', // vòng 79 S3
    );
    expect(code.login).toContain('Hoặc đăng nhập ở cổng đăng nhập chung');
    expect(code.login).not.toContain('h-px flex-1');
    expect(code.login).toContain(
      'className="flex min-h-[48px] min-w-[44px] w-full max-w-none items-center justify-start gap-1.5 break-words rounded-sm border border-[#003087] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#003087] shadow-none hover:bg-[#F0F4F5] hover:text-[#003087]',
    );
    expect(code.login).not.toContain('text-center');
  });

  it('lỗi nhóm ủy quyền vạch trái đỏ căn trái, tổng chẩn đoán hết ngang', () => {
    expect(code.appOrg).toContain(
      'className="mt-2 w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-3 text-left text-sm font-semibold text-red-700 shadow-none [overflow-wrap:anywhere] forced-colors:border-l-[Highlight]"',
    );
    expect(code.diagnose).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center gap-2 break-words rounded-sm border border-[#d8dde0] bg-white border-l-4 border-l-[#003087] px-4 py-2 text-left forced-colors:border-l-[Highlight]',
    );
  });

  it('toàn bộ src/components (trừ Shell) hết bo trần/gradient/đa sắc/bóng nặng', () => {
    const dir = join(process.cwd(), 'src/components');
    for (const name of readdirSync(dir).filter(
      (n) => n.endsWith('.tsx') && n !== 'Shell.tsx',
    )) {
      const src = strip(readFileSync(join(dir, name), 'utf8'));
      expect(src, name).not.toMatch(/(?<![-\w])rounded(?![-\w])/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toContain('mx-auto');
      if (name !== 'VisitNumChart.tsx') {
        expect(src, name).not.toContain('border-dashed');
      }
    }
  });
});
