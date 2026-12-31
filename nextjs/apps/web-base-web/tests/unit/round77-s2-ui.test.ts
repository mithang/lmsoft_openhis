import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 77 S2 web-base-web — giao diện mẫu 3 trong src/app
 * (trang): trắng full màn hình căn trái, một xanh #003087,
 * đỏ chỉ lỗi thật, đích chạm 44px, tiếng Việt đủ dấu.
 * Quy trình: Planning → Review → Development → Testing →
 * Review → Publishing (chỉ commit branch, không merge/push;
 * Publishing thuộc parent).
 *
 * Planning/Review (quét trên nền 30a2c33b1, 52 tệp .tsx
 * trong src/app): đa sắc Tailwind/nền xám Tailwind/bóng
 * nặng/bo lớn/viền đứt/căn giữa chữ/mx-auto đều 0; đỏ chỉ ở
 * khóa tài khoản/lỗi/chưa kết nối kèm chữ; mọi nút/liên
 * kết/ô nhập đã min-h 44–48px. Lệch còn sót:
 * (1) chip co cụm: nhãn "Lỗi hệ thống"/"404" ml-auto hộp nhỏ
 * góc phải (error/not-found), chip đếm "{n} mục" hộp nhỏ đẩy
 * phải (trang chủ), chip trạng thái kết nối inline-flex
 * px-2.5 py-1 text-xs trong bảng (trang chủ), ba chip trong
 * ô bảng người dùng (mã khoa/tổ chức/trạng thái) hộp viền co
 * theo chữ; (2) max-w-full ×12 ở section/banner/bọc bảng
 * lệch chuẩn w-full min-w-0 max-w-none toàn cổng; (3) bo
 * góc rounded-[2px] ×70 ở 4 tệp quan-tri lệch rounded-sm
 * (preset 0.25rem) của 153 chỗ còn lại; (4) chấm trang trí
 * h-1.5 trùng vạch trái ×8 (login ×3, giới thiệu ×4, đổi
 * mật khẩu ×1) như eyebrow đăng nhập đã bỏ ở vòng 76;
 * (5) huy hiệu chữ/số h-6/h-7/h-9 lệch chuẩn h-11 toàn cổng
 * (mũi tên quay lại, biểu tượng ghi chú, số bước hướng dẫn,
 * dấu › thẻ chỉ số, VH đăng nhập, số 01/02); (6) đoạn lưu ý
 * dưới biểu mẫu đăng nhập text-xs nhỏ hơn chữ thường text-sm.
 *
 * Senior tự duyệt: chip/hộp co cụm thành chữ/hàng hết ngang
 * căn trái (bảng chữ trước, không hộp trong ô; trạng thái
 * giữ chấm tròn kèm chữ, đỏ chỉ khi khóa/chưa kết nối thật,
 * chấm trạng thái người dùng về tròn h-2 như trang chủ để
 * vẫn khớp selector forced-colors/in của globals); max-w-full
 * về w-full min-w-0 max-w-none; rounded-[2px] về rounded-sm;
 * bỏ chấm trang trí trùng vạch trái; huy hiệu về h-11 w-11;
 * lưu ý đăng nhập lên text-sm. Giữ nguyên: sắc hover
 * #00215C đã duyệt các vòng trước (còn ở src/components —
 * slice S3), eyebrow text-xs in hoa trên tiêu đề, chấm trạng
 * thái kèm chữ, vạch nhấn h-1 w-16, border-t-4 đầu trang,
 * justify-center trong nút/huy hiệu, căn giữa dọc hộp hết
 * ngang trang lỗi/đổi mật khẩu, mã inline trong câu, nền
 * #F0F4F5 khi hover/ô chỉ đọc, biểu tượng SVG trong huy hiệu.
 * Giữ nguyên câu chữ, nhãn aria, route, logic — chỉ trình
 * bày. Không chạm src/components (S3) và globals.css (S5).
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
  home: 'src/app/page.tsx',
  error: 'src/app/error.tsx',
  notFound: 'src/app/not-found.tsx',
  login: 'src/app/login/page.tsx',
  about: 'src/app/gioi-thieu/page.tsx',
  changePassword: 'src/app/doi-mat-khau/page.tsx',
  users: 'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
  catalog: 'src/app/du-lieu-co-ban/CatalogClient.tsx',
  guide: 'src/app/danh-muc-thuoc/PremiumGuideStrip.tsx',
  hero: 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);
const count = (src: string, needle: string) => src.split(needle).length - 1;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe('vòng 77 S2 — src/app mẫu 3, hết chip co cụm/max-w-full/bo lệch', () => {
  it('nhãn trang lỗi/404 hết chip ml-auto, thành chữ căn trái', () => {
    for (const [src, label] of [
      [code.error, 'Lỗi hệ thống'],
      [code.notFound, '404'],
    ] as const) {
      expect(src).toContain(
        `<span className="block text-sm font-bold text-[#003087]">${label}</span>`,
      );
      expect(src).not.toContain('ml-auto');
    }
  });

  it('trang chủ hết chip đếm/chip trạng thái, hàng hết ngang căn trái', () => {
    expect(code.home).toContain(
      '<h3 className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">',
    );
    expect(code.home).toContain(
      '<span className="text-sm font-bold normal-case tracking-normal text-[#5A6B76]">',
    );
    expect(code.home).toContain(
      '`flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-1.5 break-words text-left text-sm font-bold leading-tight ${',
    );
    expect(code.home).not.toContain('bg-[#FFFFFF]');
    expect(code.home).not.toContain('justify-between gap-2 text-sm font-bold uppercase');
  });

  it('ô bảng người dùng hết chip hộp, chữ căn trái, đỏ chỉ khi khóa', () => {
    expect(code.users).toContain(
      '<span className="min-w-0 break-words font-mono text-sm font-semibold text-[#003087]"><EmptyCellText text={text(r.departmentCode)} srText="Chưa có mã khoa" /></span>', // vòng 87 S3: ô trống có chữ sr-only
    );
    expect(code.users).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left font-medium text-[#003087]">',
    );
    expect(code.users).toContain(
      '`flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words text-left text-sm font-semibold ${',
    );
    expect(code.users).toContain(
      "r.locked === true ? 'h-2 w-2 shrink-0 rounded-full bg-red-700' : 'h-2 w-2 shrink-0 rounded-full bg-[#003087]'",
    );
  });

  it('bỏ chấm trang trí trùng vạch trái, lưu ý đăng nhập text-sm, huy hiệu h-11', () => {
    for (const src of [code.login, code.about, code.changePassword]) {
      expect(src).not.toContain('h-1.5 w-1.5');
    }
    expect(code.login).toContain('text-left text-sm leading-relaxed text-[#5A6B76]');
    expect(code.login).toContain(
      'className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-white text-sm font-extrabold tracking-tight text-[#003087]"',
    );
    expect(code.guide).toContain(
      'className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-sm font-bold text-white"',
    );
    // Vòng 81 S2: hộp biểu tượng h-11 trang trí ở đầu trang danh
    // mục bỏ hẳn, mũi tên quay lại giữ dạng chữ căn trái.
    expect(code.hero).not.toContain('h-11 w-11');
    expect(code.hero).toContain(
      '<span aria-hidden="true" className="shrink-0 leading-none">←</span>',
    );
    // Vòng 80 S2: huy hiệu "›" góc phải thẻ chỉ số bỏ hẳn (dòng ghi chú đã có "›").
    expect(code.home).not.toContain(
      'className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-base font-bold leading-none text-[#003087]"',
    );
  });

  it('toàn bộ src/app hết max-w-full/rounded-[2px]/đa sắc/gradient/bóng nặng', () => {
    const appDir = join(process.cwd(), 'src/app');
    const tsx = walk(appDir).filter((f) => f.endsWith('.tsx'));
    expect(tsx.length).toBeGreaterThan(40);
    for (const full of tsx) {
      const src = strip(readFileSync(full, 'utf8'));
      const name = full.slice(appDir.length + 1);
      expect(src, name).not.toContain('max-w-full');
      expect(src, name).not.toContain('rounded-[2px]');
      expect(src, name).not.toMatch(/(?<![-\w])rounded(?![-\w])/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('border-dashed');
      expect(src, name).not.toContain('h-1.5 w-1.5');
    }
    // Section/bọc bảng trang chủ + bảng danh mục/người dùng hết ngang.
    expect(count(code.home, 'mt-6 w-full min-w-0 max-w-none')).toBe(4);
    expect(code.catalog).toContain(
      'his-crud-table w-full min-w-0 max-w-none ${mau3EmptyTableCls}',
    );
    expect(code.users).toContain(
      'data-testid="nguoi-dung-table" className={`his-crud-table w-full min-w-0 max-w-none rounded-sm ${mau3EmptyTableCls}`}',
    );
  });
});
