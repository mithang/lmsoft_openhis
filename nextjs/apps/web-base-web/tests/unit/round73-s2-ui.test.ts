import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 73 S2 web-base-web — giao diện mẫu 3 trong các trang
 * app (thanh trên xanh đậm #003087, menu ngang, không thanh
 * bên, trắng nghiêm túc, một xanh, nội dung hết chiều ngang,
 * không gradient/nhiều màu/bóng nặng/bo lớn, đỏ chỉ lỗi thật,
 * tiếng Việt đủ dấu). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit
 * branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: chỉ sửa UI trong src/app/** (không
 * Shell.tsx/globals.css/lib/docs). Quét trên nền 8aa4e5acc:
 * viền đứt 0, hộp nền xám Tailwind 0, mx-auto 0 — xám còn
 * lại đúng chỗ (hover #F0F4F5, đầu bảng, aria-disabled, ô
 * chỉ đọc) giữ nguyên. Lệch còn sót: (1) 30 mục "phạm vi
 * trang/điểm chính" dạng chip inline-flex co cụm ở 10 trang
 * (cơ sở ×3, giới thiệu, đăng nhập, quản trị người dùng ×2,
 * từ điển, ứng dụng ×2); (2) chip trạng thái kết nối trang
 * chủ inline-flex co cụm; (3) liên kết truy cập nhanh trang
 * chủ là text-center/justify-center duy nhất còn lại.
 *
 * Senior tự duyệt: mọi mục về hàng trắng hết ngang, căn trái,
 * viền liền mỏng + vạch trái một xanh #003087, đích chạm
 * 44px, chấm trạng thái giữ nguyên (đỏ chỉ khi nguồn chưa
 * kết nối — lỗi thật). Giữ nguyên câu chữ, nhãn aria, route,
 * logic — chỉ trình bày. Test cũ khóa style của đúng các tệp
 * này đã cập nhật vì chính thay đổi làm stale: dot-r31,
 * dot-r32, dot-r34 (mẫu chip cũ), round45-s3 (li inline-flex),
 * round36-s4 (đếm vạch trái trang chủ 4→5), round54-s2
 * (chip trạng thái trang chủ + đếm max-w-full giới thiệu).
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong slice
 * này, web-checker xác nhận sau hợp nhất; chip nhãn eyebrow
 * (p/span) và nút bấm inline-flex hợp lệ giữ nguyên.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const strip = (src: string) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('//'))
    .join('\n');

const ROW_SM =
  'flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#1F2A33] shadow-none';

const pages: Record<string, string> = {
  coSo: 'src/app/co-so/page.tsx',
  coSoChiTiet: 'src/app/co-so/chi-tiet/page.tsx',
  coSoUngDung: 'src/app/co-so/ung-dung/page.tsx',
  gioiThieu: 'src/app/gioi-thieu/page.tsx',
  login: 'src/app/login/page.tsx',
  nguoiDung: 'src/app/quan-tri/nguoi-dung/page.tsx',
  nguoiDungChiTiet: 'src/app/quan-tri/nguoi-dung/[account]/page.tsx',
  tuDien: 'src/app/tu-dien/page.tsx',
  ungDung: 'src/app/ung-dung/page.tsx',
  ungDungCoSo: 'src/app/ung-dung/co-so/page.tsx',
  home: 'src/app/page.tsx',
};
const code = Object.fromEntries(
  Object.entries(pages).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 73 S2 — hàng phạm vi trang mẫu 3, hết chip co cụm', () => {
  it('30 mục phạm vi/điểm chính là hàng trắng hết ngang căn trái, không còn li chip', () => {
    let total = 0;
    for (const [key, src] of Object.entries(code)) {
      expect(src, key).not.toContain('<li className="inline-flex');
      total += (src.match(/<li className="flex min-h-\[44px\] w-full/g) ?? [])
        .length;
    }
    expect(total).toBe(30);
    // Biến thể text-sm bo-sm: cơ sở ×3, giới thiệu, từ điển, ứng dụng.
    for (const key of [
      'coSo',
      'coSoChiTiet',
      'coSoUngDung',
      'gioiThieu',
      'tuDien',
      'ungDung',
    ]) {
      expect(code[key].split(ROW_SM).length - 1, key).toBe(3);
    }
    // Quản trị người dùng bo-sm như toàn cổng (vòng 77 S2), ứng dụng/cơ sở giữ text-xs,
    // đăng nhập kế thừa text-xs từ danh sách — vẫn hết ngang căn trái.
    for (const key of ['nguoiDung', 'nguoiDungChiTiet']) {
      expect(
        code[key].match(
          /<li className="flex min-h-\[44px\] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-\[#D0D7DE\] border-l-4 border-l-\[#003087\] bg-white px-4 py-2 text-left text-sm font-semibold text-\[#1F2A33\] shadow-none">/g,
        ),
        key,
      ).toHaveLength(3);
    }
    expect(code.ungDungCoSo).toContain('text-left text-xs font-semibold');
    expect(code.login).toContain(
      '<li className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left shadow-none">',
    );
    // Câu chữ tiếng Việt có dấu giữ nguyên.
    expect(code.coSo).toContain('Cơ sở cấp dưới: thêm, sửa, xóa ở cây quản trị');
    expect(code.login).toContain('Trạng thái hiệu lực rõ ràng');
    expect(code.nguoiDung).toContain('Khóa, mở khóa ở mục quản trị bên dưới');
    expect(code.ungDung).toContain('Chỉ ứng dụng đang hoạt động');
  });

  it('trang chủ: trạng thái kết nối hết chip, truy cập nhanh hết căn giữa', () => {
    expect(code.home).toContain(
      '<p className="mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-xs font-semibold text-[#1F2A33] shadow-none">',
    );
    expect(code.home).toContain(
      'Trạng thái kết nối: tất cả 5 nguồn dữ liệu đang kết nối',
    );
    // Đỏ chỉ khi có nguồn chưa kết nối (lỗi thật).
    expect(code.home).toContain(
      "blockedCount === 0 ? 'h-2 w-2 shrink-0 rounded-full bg-[#003087]' : 'h-2 w-2 shrink-0 rounded-full bg-red-700'",
    );
    expect(code.home).toContain(
      'inline-flex min-h-[44px] min-w-0 items-center justify-start gap-1.5 break-words rounded-sm px-3 py-2 text-left text-sm font-semibold shadow-none sm:flex-1',
    );
    expect(code.home).not.toContain('text-center');
  });

  it('toàn bộ src/app tsx hết text-center và viền đứt', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(join(dir, e.name))
          : e.name.endsWith('.tsx')
            ? [join(dir, e.name)]
            : [],
      );
    for (const file of walk(join(process.cwd(), 'src/app'))) {
      const src = strip(readFileSync(file, 'utf8'));
      expect(src, file).not.toContain('text-center');
      expect(src, file).not.toContain('border-dashed');
      expect(src, file).not.toContain('<li className="inline-flex');
    }
  });

  it('cả cụm không gradient/đa sắc/hộp xám/bóng nặng/bo lớn/căn giữa', () => {
    for (const [key, src] of Object.entries(code)) {
      expect(src, key).not.toMatch(/gradient/i);
      expect(src, key).not.toMatch(
        /(bg|text|border)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, key).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, key).not.toContain('mx-auto');
      expect(src, key).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, key).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
    }
  });
});
