import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 80 S2 web-base-web — giao diện mẫu 3 trong src/app
 * (trang/component trang, ngoài các tệp S3 thường chạm và
 * Shell/globals.css): thanh trên xanh đậm #003087, menu
 * ngang, không sidebar, trắng nghiêm túc, nội dung full
 * màn hình căn trái, một xanh, đỏ chỉ lỗi/phá hủy thật,
 * đích chạm 44px, tiếng Việt có dấu. Quy trình: Planning →
 * Review → Development → Testing → Review → Publishing
 * (chỉ commit branch, không merge/push; Publishing thuộc
 * parent).
 *
 * Planning/Review (quét trên nền 61d6bd690, toàn bộ .tsx
 * được phép trong src/app + Mau3Alert/OrgsClient/
 * SystemAppsClient/TopOrgsClient): đa sắc/gradient/bóng
 * nặng/bo lớn/viền đứt/mx-auto/text-center/text-right/
 * ml-auto/w-fit đều 0; rounded-full chỉ chấm trạng thái
 * h-2 kèm chữ. Lệch còn sót cùng họ vòng 79 (đầu mục
 * component justify-between đẩy meta sang phải) nhưng ở
 * src/app — 5 chỗ justify-between duy nhất còn lại:
 * DutyDoctors chữ phạm vi "Chỉ đọc · Theo chức vụ" co cụm
 * shrink-0 góc phải; giới thiệu huy hiệu trang trí h-16
 * góc phải; trang chủ thẻ chỉ số huy hiệu "›" h-11 góc
 * phải (dòng ghi chú dưới đã có "›"); UsersClient +
 * UserDetailClient hàng eyebrow justify-between với dải
 * phạm vi hết ngang. Cùng họ đẩy phải không qua
 * justify-between: PremiumCatalogHero nội dung flex-1 +
 * huy hiệu trang trí h-16 nép mép phải đầu trang danh mục.
 *
 * Senior tự duyệt: mọi đầu mục trên về hàng dọc căn trái
 * hết ngang (flex-col items-start, w-full min-w-0
 * max-w-none, nền trắng, text-left tường minh); chữ phạm
 * vi DutyDoctors xuống dưới mô tả, hết ngang căn trái,
 * min-h 44px giữ nguyên; huy hiệu trang trí h-16 (giới
 * thiệu + PremiumCatalogHero) và huy hiệu "›" thẻ chỉ số
 * bỏ hẳn — không mang thông tin, aria-hidden, dòng ghi
 * chú thẻ đã có dấu "›"; nội dung đầu trang danh mục hết
 * ngang thay flex-1. Giữ nguyên: câu chữ, aria,
 * data-testid, logic, đỏ chỉ lỗi/khóa thật, đích chạm
 * 44px của nút/liên kết/ô nhập.
 * Test cũ stale khóa chuỗi cũ được cập nhật kèm ghi chú:
 * dot-r33-s1 + dot-r34-s2 (huy hiệu h-16), round37-s3
 * (chữ phạm vi DutyDoctors), round77-s2 (huy hiệu "›"
 * trang chủ). Đỏ sẵn trên nền 61d6bd690 chứng minh bằng
 * stash nếu có (ghi ở báo cáo commit).
 * Residual: chưa kiểm trực tiếp trên trình duyệt trong
 * slice này, web-checker xác nhận sau hợp nhất; Shell
 * shadow-lg/text-center còn chờ cụm riêng.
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
  duty: 'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
  about: 'src/app/gioi-thieu/page.tsx',
  home: 'src/app/page.tsx',
  users: 'src/app/quan-tri/nguoi-dung/UsersClient.tsx',
  detail: 'src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx',
  hero: 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx',
};
const code = Object.fromEntries(
  Object.entries(files).map(([k, rel]) => [k, strip(read(rel))]),
);

describe('vòng 80 S2 — đầu mục trang mẫu 3 căn trái hết ngang', () => {
  it('DutyDoctors chữ phạm vi dưới mô tả, hết ngang căn trái', () => {
    expect(code.duty).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-3 bg-white text-left">',
    );
    expect(code.duty).toContain(
      '<span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center text-left text-sm font-medium text-[#425466]">Chỉ đọc · Theo chức vụ</span>',
    );
    expect(code.duty).toContain('Bác sĩ ngoại trú');
  });

  it('giới thiệu + PremiumCatalogHero bỏ huy hiệu trang trí h-16 mép phải', () => {
    expect(code.about).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-5 bg-white text-left">',
    );
    expect(code.about).toContain('Giới thiệu nền tảng Newtouch');
    expect(code.hero).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-5 bg-white text-left">',
    );
    expect(code.hero).toContain(
      '<div className="w-full min-w-0 max-w-none text-left">',
    );
    for (const src of [code.about, code.hero]) {
      expect(src).not.toContain('h-16 w-16');
    }
  });

  it('thẻ chỉ số trang chủ bỏ huy hiệu › góc phải, nhãn hết ngang', () => {
    expect(code.home).toContain(
      '<span className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">',
    );
    expect(code.home).not.toContain(
      'flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-[#D0D7DE] bg-white text-base font-bold leading-none text-[#003087]',
    );
    expect(code.home).toContain('Đang kết nối');
    expect(code.home).toContain('Chưa kết nối');
  });

  it('UsersClient + UserDetailClient hàng eyebrow/phạm vi căn trái', () => {
    expect(code.users).toContain(
      '<div className="flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">',
    );
    expect(code.users).toContain('Dữ liệu thật · Chỉ đọc');
    expect(code.detail).toContain(
      '<div className="mb-4 flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">',
    );
    expect(code.detail).toContain('Chỉ đọc · Dữ liệu thật');
  });

  it('cụm đã sửa hết justify-between/đa sắc/gradient/bóng nặng/căn giữa', () => {
    for (const [name, src] of Object.entries(code)) {
      expect(src, name).not.toContain('justify-between');
      expect(src, name).not.toMatch(/gradient/i);
      expect(src, name).not.toMatch(
        /(bg|text|border|ring|outline)-(amber|yellow|green|emerald|teal|cyan|sky|indigo|violet|purple|pink|rose|orange|lime|blue)-\d/,
      );
      expect(src, name).not.toMatch(/bg-(gray|slate|zinc|neutral|stone)-\d/);
      expect(src, name).not.toMatch(/shadow-(sm|md|lg|xl|2xl|inner)\b/);
      expect(src, name).not.toMatch(/rounded-(md|lg|xl|2xl|3xl)\b/);
      expect(src, name).not.toContain('border-dashed');
      expect(src, name).not.toContain('mx-auto');
      expect(src, name).not.toContain('text-center');
      expect(src, name).not.toContain('ml-auto');
    }
  });
});
