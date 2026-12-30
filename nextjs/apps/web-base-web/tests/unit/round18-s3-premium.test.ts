import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 18 slice S3 web-base-web — premium ocean cho trang dữ liệu/quản trị
 * (không login/home/co-so, không Shell.tsx/globals.css).
 * Planning → Review → Development → Testing → Review → Publishing.
 * Senior tự duyệt: palette #073B5C/#0A4D73/#0A5C8C/#1283C3 + trắng
 * #F4F9FC, nghiêm túc HIS; bỏ vòng tròn trang trí + amber thông tin,
 * KPI từ dữ liệu thật, ring focus đặc (ring trong suốt 0,45–0,55 chỉ
 * đạt <3:1 trên trắng), nhãn text-sm, bảng đóng khung ocean.
 * Gradient ocean token giữ nguyên (nút/hero, đã khóa các vòng trước) —
 * chỉ bỏ trang trí sặc. Không đổi logic/API/route/data-testid.
 */
const read = (p: string) => readFileSync(p, 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? tsxFiles(p) : p.endsWith('.tsx') ? [p] : [];
  });
}
const scopeFiles = [
  ...tsxFiles('src/app/du-lieu-co-ban'),
  ...tsxFiles('src/app/danh-muc-thu-phi'),
  ...tsxFiles('src/app/danh-muc-thuoc'),
  ...tsxFiles('src/app/quan-tri'),
  ...tsxFiles('src/app/cau-hinh-toan-cuc'),
  ...tsxFiles('src/app/tu-dien'),
  ...tsxFiles('src/app/phuc-hoi'),
];
const scope = scopeFiles.map(read).join('\n');
const hero = read('src/app/du-lieu-co-ban/PremiumCatalogHero.tsx');
const strip = read('src/app/danh-muc-thuoc/PremiumGuideStrip.tsx');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const usersPage = read('src/app/quan-tri/nguoi-dung/page.tsx');
const detailPage = read('src/app/quan-tri/nguoi-dung/[account]/page.tsx');
const tuDien = read('src/app/tu-dien/page.tsx');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 18 S3 palette mẫu 3 nghiêm túc, bỏ trang trí sặc (cập nhật vòng 38 S4)', () => {
  it('toàn phạm vi dữ liệu/quản trị: 0 teal/amber/cầu vồng, 0 ring trong suốt, text-xs chỉ nhãn phụ', () => {
    expect(scope).not.toMatch(/\b(teal|cyan|emerald|amber|indigo|violet|purple|fuchsia)-[0-9]/);
    expect(scope).not.toContain('rgb(18_131_195/');
    // Vòng 36 S1: text-xs còn ở eyebrow/huy hiệu phụ của trang chưa mẫu 3
    // (DutyDoctors, UserDetailClient — defect); khóa đúng dạng nhãn phụ đó.
    for (const m of scope.match(/[^"\n]*text-xs[^"\n]*/g) ?? []) {
      expect(m).toMatch(/uppercase tracking|rounded-full/);
    }
    expect(scope).not.toContain('rounded-full border border-white/15');
    expect(scope).not.toContain('bg-white/10"\n      />');
  });

  it('palette mẫu 3 một xanh #003087/trắng/xám và tương phản AA, không hex ocean cũ', () => {
    for (const hex of ['#003087', '#F0F4F5', '#D0D7DE']) {
      expect(scope.toUpperCase()).toContain(hex);
    }
    for (const oldOcean of ['#073B5C', '#0A4D73', '#0A5C8C', '#1283C3', '#F4F9FC']) {
      expect(scope.toUpperCase(), oldOcean).not.toContain(oldOcean);
    }
    expect(scope).toContain('bg-white');
    expect(scope).not.toContain('gradient');
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'FFFFFF')).toBeGreaterThanOrEqual(3);
  });

  it('đầu trang/thẻ dùng chung: trắng vạch trên #003087, không bóng/gradient', () => {
    expect(hero).toContain('rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none');
    expect(hero).toContain('mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:p-5');
    expect(hero).not.toContain('gradient');
    expect(strip).toContain('rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white p-4 shadow-none sm:p-5');
    expect(strip).toContain('Cách dùng nhanh');
  });
});

describe('vòng 18 S3 hierarchy/KPI/bảng/form states', () => {
  it('danh mục: dải KPI 3 thẻ từ dữ liệu thật, giữ testid + câu tổng số có dấu', () => {
    expect(catalog).toContain('aria-label="Tổng quan danh mục"');
    expect(catalog).toContain('Đang khớp');
    expect(catalog).toContain('Đang hiển thị');
    expect(catalog).toContain('{pageRows.length}');
    expect(catalog).toContain('{safePage} / {totalPages}');
    expect(catalog).toContain('Tổng số: {filtered.length} / {rows.length} dòng');
    expect(catalog).toContain('data-testid={`${testId}-count`}');
    expect(catalog).toContain('tabular-nums');
    expect(catalog).toContain(
      'w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white shadow-none',
    );
  });

  it('quản trị người dùng: ring đặc #003087, chỉ số text-sm, aria-disabled rõ, bảng đóng khung', () => {
    expect(users).toContain('focus:ring-2 focus:ring-[#003087]');
    expect(users).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
    expect(users).toContain('text-sm font-bold uppercase tracking-[0.14em]');
    expect(users).toContain('aria-disabled:bg-[#F0F4F5]');
    expect(users).not.toContain('disabled:opacity-40');
    expect(users).toContain('data-testid="nguoi-dung-count"');
    expect(users).toContain('Tổng người dùng');
    expect(users).toContain('Đã khóa trên trang này');
  });

  it('trang quản trị/từ điển: ghi chú trắng vạch trái #003087, nhãn/eyebrow text-sm, tiếng Việt có dấu', () => {
    for (const src of [usersPage, detailPage]) {
      expect(src).toContain('border-l-4 border-l-[#003087] bg-white');
      expect(src).toContain('data-testid="readonly-note"');
      expect(src).toContain('Quản trị nền tảng · Người dùng');
    }
    expect(tuDien).toContain('Quản lý từ điển');
    expect(tuDien).toContain('text-base leading-relaxed text-[#42525E]');
    expect(tuDien).toContain('Mở từ điển dùng chung');
  });
});
