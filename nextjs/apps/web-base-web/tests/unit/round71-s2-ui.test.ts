import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 71 S2 web-base-web — giao diện mẫu 3 (thanh trên xanh
 * đậm #003087, menu ngang, không thanh bên, trắng nghiêm túc,
 * một xanh, nội dung hết chiều ngang, không gradient/nhiều
 * màu/bóng nặng/bo lớn, đỏ chỉ lỗi thật, tiếng Việt đủ dấu).
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review: phạm vi đúng ba tệp TopOrgsClient,
 * Mau3Alert, Mau3States; không đụng Shell.tsx. Lệch còn sót
 * trên nền 01b95e5d2: (1) trạng thái rỗng trong bảng
 * (mau3EmptyTableCls) chưa khai trắng/hết ngang/màu chữ theo
 * vạch — hộp rỗng của gói dùng chung không tự khai màu chữ
 * nên vạch trái currentColor của globals.css hiện xám đậm kế
 * thừa thay vì một xanh, còn cụm giữa dọc min-h 160px, đệm
 * py-8 và chữ slate ở tiêu đề/mô tả; (2) Mau3Alert và hộp
 * tải/lỗi Mau3States chưa căn trái tường minh, khối chữ trong
 * chưa hết ngang — nơi dùng căn giữa sẽ kéo theo hộp trạng
 * thái. TopOrgsClient không tự khai màu/lớp, thừa hưởng lưới
 * dùng chung trắng hết ngang từ vòng 35/67/69, giữ nguyên.
 *
 * Senior tự duyệt: trạng thái rỗng về trắng hết ngang, căn
 * trái, vạch trái một xanh qua màu chữ hộp ngoài, chữ trong
 * tối tường minh, bỏ cụm giữa dọc; hộp cảnh báo/tải/lỗi căn
 * trái tường minh, khối chữ hết ngang. Giữ nguyên vai trò,
 * câu chữ, đích chạm 44px, logic nơi dùng — chỉ trình bày.
 * Test cũ khóa style của đúng ba tệp này đã cập nhật vì chính
 * thay đổi làm stale: round56 (hộp lỗi căn trái), round60
 * (khối chữ trong Mau3Alert hết ngang căn trái). Residual:
 * chưa kiểm trực tiếp trên trình
 * duyệt trong slice này, web-checker xác nhận sau hợp nhất.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const alert = strip(read('src/components/Mau3Alert.tsx'));
const states = strip(read('src/components/Mau3States.tsx'));
const topOrgs = strip(read('src/components/TopOrgsClient.tsx'));

describe('vòng 71 S2 — Mau3Alert/Mau3States/TopOrgsClient mẫu 3', () => {
  it('Mau3Alert trắng hết ngang căn trái, vạch một xanh, đỏ chỉ lỗi thật', () => {
    expect(alert).toContain(
      'w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 bg-white px-4 py-3 text-left text-sm shadow-none',
    );
    expect(alert).toContain(
      "danger ? 'border-l-red-700' : 'border-l-[#003087]'",
    );
    expect(alert).toContain("danger ? 'text-red-800' : 'text-[#003087]'");
    expect(alert).toContain(
      'w-full min-w-0 max-w-none break-words text-left font-bold leading-relaxed [overflow-wrap:anywhere]',
    );
    expect(alert).toContain(
      '<div className="w-full min-w-0 max-w-none break-words text-left leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">',
    );
    expect(alert).toContain('role="alert"');
  });

  it('Mau3States tải/lỗi trắng hết ngang căn trái, chữ trong tối, nút 44px', () => {
    expect(states).toContain(
      'flex min-h-[96px] w-full min-w-0 max-w-none items-center gap-3 rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left text-[#003087] shadow-none',
    );
    expect(states).toContain(
      '<p className="min-w-0 flex-1 break-words text-left text-sm font-medium leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">',
    );
    // Vòng 78 S2 cập nhật stale: hộp lỗi thêm forced-colors Highlight.
    expect(states).toContain(
      '<div className="w-full min-w-0 max-w-none rounded-sm border border-[#d8dde0] border-l-4 border-l-red-700 bg-white px-4 py-4 text-left text-red-800 shadow-none forced-colors:border-l-[Highlight]">',
    );
    expect(states).toContain(
      '<p className="w-full min-w-0 max-w-none break-words text-left font-bold leading-relaxed text-red-800 [overflow-wrap:anywhere]">',
    );
    expect(states).toContain(
      '<p className="mt-1 w-full min-w-0 max-w-none break-words text-left text-sm leading-relaxed text-[#212b32] [overflow-wrap:anywhere]">',
    );
    expect(states).toContain('min-h-[44px] min-w-[44px]');
    expect(states).toContain('Thử lại');
  });

  it('trạng thái rỗng trong bảng trắng hết ngang, vạch một xanh, hết cụm giữa', () => {
    // Màu chữ hộp ngoài một xanh để vạch currentColor của
    // globals.css đúng một xanh, không xám đậm kế thừa.
    expect(states).toContain('[&_[role=status]]:!text-[#003087]');
    expect(states).toContain('[&_[role=status]]:!w-full');
    expect(states).toContain('[&_[role=status]]:!min-w-0');
    expect(states).toContain('[&_[role=status]]:!max-w-none');
    expect(states).toContain('[&_[role=status]]:!bg-white');
    expect(states).toContain('[&_[role=status]]:!justify-start');
    expect(states).toContain('[&_[role=status]]:!min-h-[96px]');
    expect(states).toContain('[&_[role=status]]:!py-4');
    expect(states).toContain('[&_[role=status]]:!shadow-none');
    // Chữ tiêu đề/mô tả tối tường minh, hết ngang căn trái,
    // không còn slate của gói dùng chung.
    expect(states).toContain('[&_[role=status]_p]:!w-full');
    expect(states).toContain('[&_[role=status]_p]:!text-left');
    expect(states).toContain('[&_[role=status]_p]:!text-[#212b32]');
    // Khóa cũ vòng 55 giữ nguyên.
    expect(states).toContain('[&_[role=status]>span:first-child]:hidden');
    expect(states).toContain('[&_[role=status]]:!items-start');
    expect(states).toContain('[&_[role=status]]:!text-left');
    expect(states).toContain('[&_[role=status]]:!px-4');
    expect(states).toContain('[&_[role=status]_p]:!max-w-none');
  });

  it('TopOrgsClient không tự khai màu/lớp, thừa hưởng lưới trắng dùng chung', () => {
    expect(topOrgs).toContain('export function TopOrgsClient()');
    expect(topOrgs).toContain("listAction: 'Organize_GetGridJson'");
    expect(topOrgs).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(topOrgs).not.toContain('className');
  });

  it('cả cụm không gradient/đa sắc/căn giữa hộp/viền đứt/bóng nặng/bo lớn', () => {
    for (const code of [alert, states, topOrgs]) {
      expect(code).not.toMatch(/gradient/i);
      expect(code).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(code).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(code).not.toContain('text-center');
      expect(code).not.toContain('mx-auto');
      expect(code).not.toContain('border-dashed');
      expect(code).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(code).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
    }
    // Đỏ chỉ ở hộp lỗi thật, không ở hộp cảnh báo thường/tải.
    expect(alert.match(/red-\d+/g)).toHaveLength(3);
    expect(states).not.toMatch(/border-l-red-700 bg-white px-4 py-4 text-left text-\[#003087\]/);
  });
});
