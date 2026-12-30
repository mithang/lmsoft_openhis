import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Mẫu 3 S4: dữ liệu cơ bản/thuốc/từ điển trắng nghiêm túc, xanh biển
// đậm một màu phẳng, toàn màn hình (bỏ max-width/gom giữa, bảng trải
// hết ngang, padding 16-24px). Chỉ trình bày: giữ nghiệp vụ/API/testid.
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
function walk(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}
const scope = [
  ...walk('src/app/du-lieu-co-ban').filter((p) => p.endsWith('.tsx')),
  ...walk('src/app/tu-dien').filter((p) => p.endsWith('.tsx')),
  ...[
    'CatalogClient', 'MedicineSearch', 'MedicineDetail', 'DiagnoseLookup',
    'ItemsDataByType', 'SysDictionary', 'SupplierSearch', 'SupplierDetail',
    'MaterialSearch',
  ].map((n) => `src/components/${n}.tsx`),
];
const all = scope.map((p) => [p, read(p)] as const);

describe('mẫu 3 S4 dữ liệu cơ bản/thuốc/từ điển', () => {
  it('không còn gradient hay nhiều màu trang trí trong phạm vi', () => {
    for (const [p, src] of all) {
      expect(src, p).not.toMatch(/gradient/i);
      expect(src, p).not.toMatch(
        /(bg|text|border|ring)-(amber|emerald|green|teal|sky|blue|indigo|violet|purple|pink|orange|yellow|lime|cyan|rose)-\d/,
      );
    }
  });

  it('bỏ max-width gom giữa và mx-auto (chỉ giữ max-w-full chống tràn)', () => {
    for (const [p, src] of all) {
      expect(src, p).not.toContain('mx-auto');
      expect(src, p).not.toMatch(/max-w-(sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)\b/);
    }
  });

  it('hero trắng phẳng một màu xanh biển đậm, padding 16-24px, hết ngang', () => {
    const premium = read('src/app/du-lieu-co-ban/DuLieuPremium.tsx');
    expect(premium).toContain('w-full rounded-lg border border-[#D7E6EF] border-l-4 border-l-[#003087] bg-white p-4');
    expect(premium).toContain('[background-image:none] sm:p-6');
    expect(premium).toContain('[&_table]:w-full');
    for (const p of ['src/app/tu-dien/page.tsx', 'src/app/tu-dien/loai-tu-dien/page.tsx']) {
      const src = read(p);
      expect(src, p).toContain('bg-white p-4 text-slate-900 shadow-none [background-image:none] sm:p-6');
      expect(src, p).not.toContain('blur-3xl');
    }
  });

  it('bảng trải hết ngang', () => {
    for (const [p, src] of all) {
      for (const m of src.matchAll(/<table className="([^"]*)"/g)) {
        expect(m[1], `${p}: ${m[1]}`).toContain('w-full');
      }
    }
    const catalog = read('src/components/CatalogClient.tsx');
    expect(catalog).toContain('.bh-catalog3292 table{width:100%');
    expect(catalog).toContain('thead th{position:sticky;top:0;z-index:2;background:#003087');
  });

  it('giữ testid nghiệp vụ chính', () => {
    expect(read('src/components/SysDictionary.tsx')).toContain('data-testid="tu-dien-table"');
    expect(read('src/components/DiagnoseLookup.tsx')).toContain('data-testid="chan-doan-search-input"');
    expect(read('src/components/CatalogClient.tsx')).toContain('data-testid={`${testId}-table`}');
  });
});
