import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Mẫu 3 S5 (web-base-hosp): thanh toán / giường bệnh / sản phẩm /
 * phục hồi trắng nghiêm túc, một màu xanh biển đậm #003087 đặc,
 * không màu chuyển, không thẻ nhiều màu, không chip sặc sỡ; trải
 * hết chiều ngang (không giới hạn bề rộng, không căn giữa), bảng
 * và sơ đồ giường hết ngang, đệm 16–24px. Giữ nghiệp vụ/API/
 * testid; trạng thái giường chỉ màu chức năng tối thiểu.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(join(appRoot, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    return statSync(join(appRoot, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

const scopeFiles = [
  ...walk('src/app/thanh-toan'),
  ...walk('src/app/san-pham'),
  ...walk('src/app/phuc-hoi'),
  'src/components/WardBedClient.tsx',
  'src/components/ChargeItemSearch.tsx',
  'src/components/ChargeItemDetail.tsx',
].filter((f) => /\.(tsx|css)$/.test(f));
const all = scopeFiles.map((f) => [f, read(f)] as const);

describe('mẫu 3 S5: một màu xanh biển đậm, không màu chuyển/chip sặc sỡ', () => {
  it('không còn màu chuyển, lớp trang trí cũ, bo góc/bóng lớn trong phạm vi', () => {
    for (const [f, src] of all) {
      expect(src, f).not.toMatch(/gradient/);
      expect(src, f).not.toMatch(
        /his-(hero|kpi|surface|chip|eyebrow|premium|detail|table-card|table-count|back-link|state|badge|code-chip)/,
      );
      expect(src, f).not.toMatch(/rounded-(2xl|3xl)|\bshadow-(lg|xl|2xl)\b|backdrop-blur/);
    }
  });

  it('chỉ một sắc xanh biển đậm #003087 cho nền/chữ/viền nhấn', () => {
    for (const [f, src] of all) {
      const hexes = [...src.matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) =>
        m[0].toUpperCase(),
      );
      // #0F172A là slate-900 trung tính cho chữ, không phải sắc nhấn.
      // Tích hợp mẫu 3: một xanh #003087, #00215C chỉ là sắc đậm hơn
      // khi hover nút chính (cùng họ xanh), không phải màu nhấn thứ hai.
      const ocean = hexes.filter((h) => h.startsWith('#0') && h !== '#0F172A');
      for (const h of new Set(ocean)) {
        expect(['#003087', '#00215C'], f).toContain(h);
      }
      expect(src, f).not.toMatch(
        /\b(?:bg|text|border|ring)-(?:teal|emerald|amber|violet|fuchsia|purple|indigo|orange|rose|cyan|sky|pink|lime|green|yellow)-\d/,
      );
    }
  });

  it('hero thanh toán trắng, viền trên xanh biển đậm, giữ testid', () => {
    const hero = read('src/app/thanh-toan/ThanhToanHero.tsx');
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('data-testid="thanh-toan-chips"');
    expect(hero).toContain('data-testid="thanh-toan-kpi"');
    expect(hero).toContain('data-testid="thanh-toan-flow"');
    expect(hero).toContain('border-t-4 border-t-[#003087] bg-white p-4 sm:p-6');
    expect(hero).toContain('text-2xl font-bold');
    expect(hero).not.toContain('text-white drop-shadow');
  });
});

describe('mẫu 3 S5: full màn hình, bảng/sơ đồ giường hết ngang', () => {
  it('không giới hạn bề rộng (trừ max-w-none) và không căn giữa mx-auto', () => {
    for (const [f, src] of all) {
      expect(src.replaceAll('max-w-none', ''), f).not.toMatch(/\bmax-w-/);
      expect(src, f).not.toMatch(/\bmx-auto\b/);
    }
  });

  it('scope CSS trải hết ngang, đệm 16–24px, đầu bảng một màu đặc', () => {
    const css = read('src/app/thanh-toan/thanh-toan-premium.module.css');
    expect(css).toContain('width: 100%');
    expect(css).toContain('max-width: none');
    expect(css).toContain('padding: 1rem');
    expect(css).toContain('padding: 1.5rem');
    expect(css).toContain('background: #003087');
    expect(css).toContain('border-radius: 8px');
    const scope = read('src/app/thanh-toan/ThanhToanFinanceScope.tsx');
    expect(scope).toContain('data-mau3-scope="s5"');
    expect(scope).toContain('export const Mau3Scope');
  });

  it('sản phẩm/phục hồi bọc Mau3Scope, đầu trang trắng hết ngang', () => {
    for (const dir of ['src/app/san-pham', 'src/app/phuc-hoi']) {
      const pages = walk(dir).filter((f) => f.endsWith('/page.tsx'));
      expect(pages.length).toBe(3);
      for (const f of pages) {
        const src = read(f);
        expect(src, f).toContain('<Mau3Scope>');
        expect(src, f).toContain(
          'w-full max-w-none rounded-lg border border-slate-200 border-t-4 border-t-[#003087] bg-white p-4 sm:p-6',
        );
      }
    }
  });

  it('bảng và sơ đồ giường w-full, giường trải nhiều cột màn rộng', () => {
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('data-testid="bed-grid"');
    expect(ward).toContain('grid w-full grid-cols-2');
    expect(ward).toContain('xl:grid-cols-6');
    expect(ward).toContain('data-testid="relations-table"');
    expect(ward).toContain('className="w-full border-collapse text-sm"');
    const search = read('src/components/ChargeItemSearch.tsx');
    expect(search).toContain('className="w-full min-w-[900px] text-left text-sm"');
    expect(search).toContain('<tr className="bg-[#003087] text-white">');
    for (const f of [
      'src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx',
      'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
      'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
      'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
    ]) {
      expect(read(f), f).toMatch(/<table className="[^"]*\bw-full\b/);
      expect(read(f), f).toContain('bg-[#003087]');
    }
  });
});

describe('mẫu 3 S5: giữ nghiệp vụ/testid, trạng thái giường tối thiểu', () => {
  it('giữ testid/API chính của giường bệnh và hạng mục phí', () => {
    const ward = read('src/components/WardBedClient.tsx');
    for (const id of [
      'ward-bed-count',
      'bed-grid',
      'ward-bed-area-count',
      'relations-table',
      'blocked-write-panel',
    ]) {
      expect(ward).toContain(`data-testid="${id}"`);
    }
    expect(ward).toContain('data-bed-status="occupied"');
    expect(ward).toContain('rounded bg-[#003087] px-2.5 py-1');
    const search = read('src/components/ChargeItemSearch.tsx');
    expect(search).toContain('data-testid="charge-item-search-count"');
    expect(search).toContain('data-testid="charge-item-search-row"');
    const detail = read('src/components/ChargeItemDetail.tsx');
    expect(detail).toContain('data-testid="charge-item-detail-board"');
    expect(detail).toContain('xl:grid-cols-4');
  });

  it('giữ tiêu đề/trạng thái rỗng đã khôi phục ở client thanh toán', () => {
    expect(read('src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx')).toContain(
      'id="gzyb-catalogue-heading"',
    );
    expect(read('src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx')).toContain(
      'id="ward-head-select-heading"',
    );
    const agri = read(
      'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
    );
    expect(agri).toContain('id="agri-select-heading"');
    expect(agri).toContain('data-testid="agri-empty"');
  });
});
