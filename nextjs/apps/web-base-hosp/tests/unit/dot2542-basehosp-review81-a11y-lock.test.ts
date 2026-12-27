import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2542 (review81 X-21): khóa a11y/responsive tĩnh toàn portal
 * web-base-hosp. Chuẩn đối chiếu WCAG 2.2 AA (HIS/EMR SaaS): focus
 * nhìn thấy (2.4.7), reflow không cuộn ngang 2 chiều ở 320px (1.4.10),
 * target >=24px (2.5.8), label/aria/alt, th scope, vùng bảng cuộn
 * ngang tới được bằng bàn phím, viewport không khóa zoom.
 * Audit tĩnh 68 page / 126 tsx (ma trận docs/a11y-responsive-matrix.md):
 * defect thật ở component dùng chung — 0 focus-visible toàn portal,
 * 121/122 th thiếu scope, bảng dùng chung thiếu caption, khung cuộn
 * bảng không focus được, checkbox 20px, chưa khai viewport tường minh,
 * globals chưa có guard tràn ngang/focus/reduced-motion.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory()
      ? tsxFiles(p)
      : name.endsWith('.tsx')
        ? [p]
        : [];
  });
}

const SHARED_TABLE_COMPONENTS = [
  'BaseCrudClient',
  'BaseDot160Tools',
  'ChargeItemSearch',
  'MaterialSearch',
  'MedicineSearch',
  'NoticeCenter',
  'SupplierSearch',
  'SysDictionary',
  'WardBedClient',
];

describe('dot2542 X-21 viewport + globals guard', () => {
  it('layout khai viewport tường minh, không khóa zoom (maximumScale/userScalable)', () => {
    const layout = read('src/app/layout.tsx');
    expect(layout).toContain('export const viewport');
    expect(layout).toContain("width: 'device-width'");
    expect(layout).toContain('initialScale: 1');
    expect(layout).not.toContain('maximumScale:');
    expect(layout).not.toContain('userScalable:');
    expect(layout).toContain('<html lang="vi">');
  });

  it('globals: focus-visible toàn cục, guard tràn ngang, ảnh co giãn, reduced-motion', () => {
    const css = read('src/app/globals.css');
    expect(css).toContain(':focus-visible');
    expect(css).toMatch(/outline:\s*2px solid/);
    expect(css).toContain('overflow-x: clip');
    expect(css).toMatch(/img,\s*video\s*\{[^}]*max-width:\s*100%/s);
    expect(css).toContain('prefers-reduced-motion: reduce');
    // Không được xóa outline toàn cục (WCAG 2.4.7).
    expect(css).not.toMatch(/\*\s*\{[^}]*outline:\s*(none|0)/s);
  });
});

describe('dot2542 X-21 component dùng chung', () => {
  it.each(SHARED_TABLE_COMPONENTS)(
    '%s: mọi th có scope="col", bảng có caption/aria-label, khung cuộn focus được',
    (name) => {
      const src = read(`src/components/${name}.tsx`);
      const thTags = src.match(/<th\b[^>]*>/g) ?? [];
      expect(thTags.length).toBeGreaterThan(0);
      for (const th of thTags) expect(th).toContain('scope="col"');
      const tables = src.match(/<table\b[^>]*>/g) ?? [];
      expect(tables.length).toBeGreaterThan(0);
      const captions = src.match(/<caption\b/g) ?? [];
      const labelled = tables.filter((t) => t.includes('aria-label'));
      expect(captions.length + labelled.length).toBeGreaterThanOrEqual(
        tables.length,
      );
      // Khung overflow-x-auto chứa bảng phải tới được bằng bàn phím
      // (tabIndex 0 + role region + aria-label) để cuộn không cần chuột.
      const wrappers =
        src.match(/<div\b[^>]*overflow-x-auto[^>]*>/g) ?? [];
      expect(wrappers.length).toBeGreaterThan(0);
      for (const w of wrappers) {
        expect(w).toContain('tabIndex={0}');
        expect(w).toContain('role="region"');
        expect(w).toContain('aria-label');
      }
    },
  );

  it('BaseCrudClient (48 trang): focus ring input/nút, checkbox >=24px, phân trang có landmark + live', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('focus-visible:ring-2');
    expect(src).not.toContain('className="h-5 w-5"');
    expect(src).toContain('className="h-11 w-11 shrink-0 p-2.5"'); // dot-2948: checkbox 44px từ dot2896, khóa cũ h-6 stale
    expect(src).toContain('aria-label={`Phân trang danh sách ${config.title}`}'); // dot-2948
    // dot-2652: nhãn tổng nay qua pagedCountLabel (dot-2644/45),
    // vẫn trong span aria-live của nav phân trang.
    expect(src).toMatch(
      /aria-live="polite"[^>]*>\s*\{pagedCountLabel\(total, 'bản ghi', page,/s,
    );
  });

  it('BaseDot160Tools: focus ring input/nút dùng chung', () => {
    const src = read('src/components/BaseDot160Tools.tsx');
    expect(src).toContain('focus-visible:ring-2');
  });
});

describe('dot2542 X-21 khóa toàn portal (không hồi quy)', () => {
  const files = tsxFiles(join(appRoot, 'src'));
  const all = files.map((f) => readFileSync(f, 'utf8'));

  it('69 page, mọi img có alt, không tabIndex dương, không a thiếu href (dot-2879 +/doi-mat-khau)', () => {
    const pages = files.filter((f) => f.endsWith('/page.tsx'));
    expect(pages).toHaveLength(69);
    for (const raw of all) {
      // dot-2559: bo comment truoc khi quet the (chu '<a>' trong
      // comment giai thich khong phai the that).
      const src = raw.replace(/\/\*[\s\S]*?\*\//g, '');
      for (const img of src.match(/<(?:img|Image)\b[^>]*\/?>/g) ?? []) {
        expect(img).toContain('alt=');
      }
      expect(src).not.toMatch(/tabIndex=\{?[1-9]/);
      for (const a of src.match(/<a\b[^>]*>/g) ?? []) {
        expect(a).toContain('href');
      }
    }
  });

  it('outline-none chỉ khi kèm focus ring thay thế (trừ h1 focus chương trình trang lỗi)', () => {
    files.forEach((f, i) => {
      if (f.endsWith('src/app/error.tsx')) return;
      for (const line of all[i].split('\n')) {
        if (line.includes('outline-none')) {
          expect(line).toMatch(/focus(-visible)?:(ring|border)/);
        }
      }
    });
  });

  it('ma trận trang docs phủ đủ 69 route (dot-2879)', () => {
    const matrix = read('docs/a11y-responsive-matrix.md');
    const routes = matrix.match(/^\| \//gm) ?? [];
    expect(routes).toHaveLength(69);
  });
});
