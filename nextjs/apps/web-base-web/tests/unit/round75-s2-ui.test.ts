import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 75 S2 web-base-web — giao diện mẫu 3 trong src/app
 * (thanh trên xanh đậm #003087, menu ngang, không thanh bên,
 * trắng nghiêm túc, một xanh, nội dung hết chiều ngang,
 * không gradient/chip nhiều màu/viền đứt/căn giữa co cụm,
 * đỏ chỉ lỗi thật, tiếng Việt đủ dấu). Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing (chỉ
 * commit branch, không merge/push; Publishing thuộc parent).
 *
 * Planning/Review: chỉ sửa src/app (không components/
 * globals.css — slice khác). Quét trên nền 08737e568:
 * gradient/text-center/mx-auto/border-dashed/đa sắc Tailwind
 * trong src/app đều 0; đỏ chỉ ở lỗi/khóa/không kết nối thật.
 * Lệch còn sót: chip/huy hiệu inline-flex co cụm ngoài bảng
 * (eyebrow đổi mật khẩu còn thiếu min-h-44, giới thiệu, từ
 * điển ×2, nguồn/trạng thái người dùng ×3, hồ sơ người dùng
 * ×3 + danh sách vai trò, danh sách cách dùng liên hệ) và
 * hai liên kết phân trang trang chủ bo rounded (4px) lệch
 * rounded-sm toàn cổng.
 *
 * Senior tự duyệt: mọi chip trên về hàng trắng hết ngang,
 * căn trái, viền liền mỏng + vạch trái một xanh #003087
 * (trạng thái khóa giữ vạch trái đỏ vì là trạng thái lỗi
 * thật, kèm chữ), đích chạm 44px. Giữ nguyên huy hiệu trong
 * ô bảng (một xanh/trắng, đỏ chỉ khóa/lỗi — không làm méo
 * cột bảng), nút/liên kết/tab, chip mở/đóng trong summary
 * cơ sở (điều khiển tương tác), dòng trạng thái phân trang
 * không viền. Màu #425466/#00215C đã được các vòng trước
 * duyệt và khóa trong test cũ nên không đổi ở slice này.
 * Giữ nguyên câu chữ, nhãn aria, route, logic — chỉ trình
 * bày. Test cũ stale do chính thay đổi này đã cập nhật:
 * dot-r31, round37-s3, round37-s4. Residual: chưa kiểm trực tiếp trên trình duyệt trong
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
  doiMatKhau: 'src/app/doi-mat-khau/page.tsx',
  gioiThieu: 'src/app/gioi-thieu/page.tsx',
  tuDien: 'src/app/tu-dien/page.tsx',
  users: 'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
  detail: 'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  formulation: 'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
  home: 'src/app/page.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 75 S2 — src/app mẫu 3, hết chip co cụm ngoài bảng', () => {
  it('eyebrow đổi mật khẩu/giới thiệu/từ điển thành hàng trắng hết ngang căn trái', () => {
    expect(code.doiMatKhau).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-wide text-[#003087] shadow-none"',
    );
    expect(code.doiMatKhau).toContain('Bảo mật tài khoản · Base Web');
    expect(code.gioiThieu).toContain(
      'className="mb-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold uppercase tracking-wide text-[#003087] shadow-none"',
    );
    expect(
      code.tuDien.split(
        'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold uppercase tracking-[0.14em] text-[#003087] shadow-none"',
      ).length - 1,
    ).toBe(2);
    expect(code.tuDien).toContain('Dữ liệu dùng chung');
    expect(code.tuDien).toContain('Dữ liệu thật · Chỉ đọc');
  });

  it('nguồn/trạng thái người dùng và hồ sơ hết chip, đỏ chỉ trạng thái khóa', () => {
    expect(code.users).toContain(
      'className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-medium text-[#003087] shadow-none"',
    );
    expect(code.users).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-semibold text-[#003087] shadow-none"',
    );
    expect(code.users).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2.5 text-left text-sm font-medium leading-6 text-[#003087] shadow-none"',
    );
    expect(code.users).toContain('Nguồn: danh sách người dùng từ hệ thống gốc.');
    expect(code.detail).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold text-[#003087] shadow-none"',
    );
    expect(code.detail).toContain('Chỉ đọc · Dữ liệu thật');
    expect(code.detail).toContain(
      "className={`flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-[2px] border border-l-4 px-4 py-2 text-left text-sm font-bold shadow-none ${row.locked === true ? 'border-[#D0D7DE] border-l-[#B91C1C] bg-white text-[#B91C1C]' : 'border-[#D0D7DE] border-l-[#003087] bg-white text-[#1F2A33]'}`}",
    );
    expect(code.detail).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold tabular-nums text-[#003087] shadow-none"',
    );
  });

  it('danh sách vai trò/cách dùng liên hệ thành hàng hết ngang, phân trang bo nhỏ', () => {
    expect(code.detail).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-[2px] border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left font-semibold text-[#1F2A33] shadow-none"',
    );
    expect(code.formulation).toContain(
      'className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-medium text-[#1f2a33] shadow-none"',
    );
    expect(
      code.home.split(
        'className="inline-flex min-h-[44px] items-center rounded-sm px-2 font-medium text-[#003087] underline',
      ).length - 1,
    ).toBe(2);
  });

  it('toàn bộ src/app hết gradient/căn giữa/viền đứt/đa sắc/bóng nặng/bo lớn', () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? walk(join(dir, e.name))
          : e.name.endsWith('.tsx')
            ? [join(dir, e.name)]
            : [],
      );
    for (const path of walk(join(process.cwd(), 'src/app'))) {
      const src = strip(readFileSync(path, 'utf8'));
      expect(src, path).not.toContain('text-center');
      expect(src, path).not.toContain('mx-auto');
      expect(src, path).not.toContain('border-dashed');
      expect(src, path).not.toMatch(/gradient/i);
      expect(src, path).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, path).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, path).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, path).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, path).not.toMatch(/(?<![-\w])rounded(?![-\w])/);
    }
  });
});
