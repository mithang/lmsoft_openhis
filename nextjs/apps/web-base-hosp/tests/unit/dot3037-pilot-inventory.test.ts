import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';
import { KNOWN_NEXT_HREFS } from '@/lib/dynamic-menu';
import { INVENTORY_COUNT } from '@/lib/inventory-count';
import { LEGACY_ROUTE_REDIRECTS } from '@/lib/legacy-route-redirects';

/**
 * dot-3037 pilot inventory: kiểm kê controller/action/page/BFF của
 * web-base-hosp tại base V2.2 65cc2fe64, recount thật từ code.
 * Defect đã sửa: INVENTORY_COUNT.pages lệch 68 (page /doi-mat-khau
 * thêm ở dot-2865 chưa cập nhật) làm count:inventory exit 1 —
 * nay 69 = 61 href menu + 4 page tĩnh ngoài menu + 4 page động.
 * Bảng đầy đủ + residual ngoài phạm vi: docs/pilot-inventory-dot3037.md.
 */

const appRoot = join(__dirname, '..', '..');
const srcApp = join(appRoot, 'src', 'app');

function walk(dir: string, name: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, name, out);
    else if (entry.name === name) out.push(full);
  }
  return out;
}

function routeOf(file: string): string {
  const rel = relative(srcApp, join(file, '..'));
  return rel === '' ? '/' : `/${rel.split(/[\\/]/).join('/')}`;
}

const pageFiles = walk(srcApp, 'page.tsx');
const pages = pageFiles.map(routeOf).sort();
const bffFiles = walk(srcApp, 'route.ts');
const bffs = bffFiles.map(routeOf).sort();

function matchesRoute(path: string, routes: string[]): boolean {
  const clean = path.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  if (routes.includes(clean)) return true;
  return routes.some(
    (r) =>
      r.includes('[') &&
      new RegExp(`^${r.replace(/\[[^\]]+\]/g, '[^/]+')}$`).test(clean),
  );
}

describe('dot-3037 kiểm kê pilot web-base-hosp', () => {
  it('69 page = 61 href menu + 4 tĩnh ngoài menu + 4 động; hằng số khớp', () => {
    expect(pages).toHaveLength(69);
    expect(INVENTORY_COUNT.pages).toBe(69);
    expect(KNOWN_NEXT_HREFS).toHaveLength(61);
    expect(new Set(KNOWN_NEXT_HREFS).size).toBe(61);
    for (const href of KNOWN_NEXT_HREFS) expect(pages).toContain(href);
    const dynamic = pages.filter((p) => p.includes('['));
    expect(dynamic).toEqual([
      '/du-lieu-co-ban/danh-muc-thu-phi/[sfxmCode]',
      '/du-lieu-co-ban/danh-muc-thuoc/[ypCode]',
      '/du-lieu-co-ban/nha-cung-cap-thuoc/[gysCode]',
      '/to-chuc/nguoi-dung/[account]',
    ]);
    const staticOutsideMenu = pages.filter(
      (p) => !p.includes('[') && !KNOWN_NEXT_HREFS.includes(p),
    );
    expect(staticOutsideMenu).toEqual([
      '/doi-mat-khau',
      '/du-lieu-co-ban/khoa-duoc/danh-sach-mo',
      '/forbidden',
      '/login',
    ]);
  });

  it('41 BFF route, 46 handler method, route nào cũng có method', () => {
    expect(bffs).toHaveLength(41);
    expect(INVENTORY_COUNT.bffRoutes).toBe(41);
    let handlers = 0;
    for (const file of bffFiles) {
      const src = readFileSync(file, 'utf8');
      const methods = [
        ...src.matchAll(
          /export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/g,
        ),
        ...src.matchAll(/export\s+const\s+(GET|POST|PUT|PATCH|DELETE)\s*=/g),
      ];
      expect(methods.length, routeOf(file)).toBeGreaterThan(0);
      handlers += methods.length;
    }
    expect(handlers).toBe(46);
  });

  it('allowlist 271 = đọc 170 + ghi 101, giao nhau 0, 53 controller gốc', () => {
    const read = Object.keys(BASE_READ_ACTIONS);
    const write = Object.keys(BASE_WRITE_ACTIONS);
    expect(read).toHaveLength(170);
    expect(write).toHaveLength(101);
    expect(read.filter((k) => write.includes(k))).toEqual([]);
    const controllers = new Set(
      [...read, ...write].map((k) => k.split('_')[0]),
    );
    expect(controllers.size).toBe(53);
  });

  it('129 legacy redirect: legacy duy nhất, mọi đích là page thật', () => {
    expect(LEGACY_ROUTE_REDIRECTS).toHaveLength(129);
    const legacies = LEGACY_ROUTE_REDIRECTS.map((r) =>
      r.legacy.toLowerCase(),
    );
    expect(new Set(legacies).size).toBe(129);
    for (const row of LEGACY_ROUTE_REDIRECTS) {
      expect(pages, row.legacy).toContain(row.destination);
    }
    expect(
      new Set(LEGACY_ROUTE_REDIRECTS.map((r) => r.destination)).size,
    ).toBe(49);
  });

  it('link nội bộ literal trong src không hỏng (href/push/fetch)', () => {
    const srcFiles: string[] = [];
    const collect = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) collect(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(full);
      }
    };
    collect(join(appRoot, 'src'));
    const broken: string[] = [];
    for (const file of srcFiles) {
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(
        /(?:href\s*=\s*|href:\s*|push\(|replace\(|redirect\(|fetch\()\s*\{?\s*[`'"](\/[^`'"\s}]*)/g,
      )) {
        const url = m[1].split('${')[0];
        if (url.startsWith('/api/')) {
          if (!matchesRoute(url, bffs)) broken.push(`${file}: ${url}`);
        } else if (!matchesRoute(url, pages)) {
          broken.push(`${file}: ${url}`);
        }
      }
    }
    expect(broken).toEqual([]);
  });

  it('69/69 page có title tiếng Việt có dấu', () => {
    const diacritic =
      /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
    for (const file of pageFiles) {
      const src = readFileSync(file, 'utf8');
      const title = /title:\s*'([^']+)'/.exec(src)?.[1];
      expect(title, routeOf(file)).toBeTruthy();
      expect(diacritic.test(title ?? ''), routeOf(file)).toBe(true);
    }
  });

  it('tài liệu kiểm kê ghi đúng số chốt', () => {
    const doc = readFileSync(
      join(appRoot, 'docs', 'pilot-inventory-dot3037.md'),
      'utf8',
    );
    for (const needle of [
      '**69** (65 tĩnh + 4 động)',
      '**61**, duy nhất, 61/61 có page thật',
      '**41** route, **46** handler method',
      '**271** = đọc **170** + ghi **101**',
      '**129** dòng',
      'Đủ 59 trang',
    ]) {
      expect(doc).toContain(needle);
    }
  });
});
