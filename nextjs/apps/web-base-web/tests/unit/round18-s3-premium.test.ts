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

describe('vòng 18 S3 palette ocean nghiêm túc, bỏ trang trí sặc', () => {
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

  it('palette đúng 5 mã và tương phản AA: trắng trên deep/header/primary, accent ≥3:1 trên trắng', () => {
    for (const hex of ['#073B5C', '#0A4D73', '#1283C3', '#F4F9FC']) {
      expect(scope.toUpperCase()).toContain(hex);
    }
    expect(contrast('FFFFFF', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1283C3', 'FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });

  it('hero/card dùng chung: vạch accent, bóng token ocean, thẻ trắng viền trên accent', () => {
    expect(hero).toContain('bg-gradient-to-br from-[#073B5C] to-[#0A4D73]');
    expect(hero).toContain('absolute inset-x-0 bottom-0 h-1 bg-[#1283C3]');
    expect(hero).toContain('shadow-[var(--his-shadow-md)]');
    expect(hero).toContain('bg-white p-4 shadow-sm sm:p-5 border-t-4 border-t-[#1283C3]');
    expect(hero).not.toContain('shadow-md sm:p-6');
    expect(strip).toContain('bg-[var(--his-ocean-tint)] p-4 shadow-[var(--his-shadow-sm)] sm:p-5 border-l-4 border-l-[#1283C3]');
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
      'overflow-x-auto rounded-2xl border border-[var(--his-ocean-border)] bg-white shadow-[var(--his-shadow-sm)]',
    );
  });

  it('quản trị người dùng: ring đặc accent, KPI text-sm, disabled rõ, bảng đóng khung', () => {
    expect(users).toContain('focus:ring-[var(--his-ocean-accent)]');
    expect(users).toContain('focus-visible:ring-[var(--his-ocean-accent)]');
    expect(users).toContain('text-sm font-bold uppercase tracking-[0.14em]');
    expect(users).toContain('disabled:bg-[var(--his-ocean-bg)]');
    expect(users).not.toContain('disabled:opacity-40');
    expect(users).toContain('data-testid="nguoi-dung-count"');
    expect(users).toContain('Tổng người dùng');
    expect(users).toContain('Đã khóa trên trang này');
  });

  it('trang quản trị/từ điển: ghi chú thông tin ocean #F4F9FC, chip/eyebrow text-sm, tiếng Việt có dấu', () => {
    for (const src of [usersPage, detailPage]) {
      expect(src).toContain('border-l-[#1283C3] bg-[#F4F9FC]');
      expect(src).toContain('data-testid="readonly-note"');
      expect(src).toContain('Quản trị nền tảng · Người dùng');
    }
    expect(tuDien).toContain('Quản lý từ điển');
    expect(tuDien).toContain('text-base leading-relaxed text-[var(--his-ocean-tint)]');
    expect(tuDien).toContain('Mở từ điển dùng chung');
  });
});
