import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3039 slice a11y/assets web-base-hosp, base V2.2 65cc2fe64.
 * Quy trình 6 bước: Planning (rà defect: thiếu favicon/icon/manifest,
 * metadata thiếu applicationName/openGraph vi_VN/themeColor) -> Review
 * (senior tự approve: biểu tượng SVG chung Viet HIS — dấu thập y tế,
 * không bịa logo/tên bệnh viện; màu chủ đạo ocean #073b5c (dot-3342,
 * khớp theme/manifest), trắng trên nền này tương phản 11,74:1) -> Development
 * (public/icon.svg + public/manifest.webmanifest + metadata/viewport
 * trong layout.tsx) -> Testing (FAIL-on-base, targeted vitest +
 * eslint) -> Review (đối chiếu nhất quán màu/tên/ngôn ngữ 3 nơi) ->
 * Publishing (commit local cho parent; không merge/push).
 */

const root = join(__dirname, '..', '..');
const layout = readFileSync(join(root, 'src/app/layout.tsx'), 'utf8');
const iconPath = join(root, 'public/icon.svg');
const manifestPath = join(root, 'public/manifest.webmanifest');

describe('dot-3039 metadata layout', () => {
  it('khai applicationName, manifest và icons trỏ tới asset thật', () => {
    expect(layout).toContain("applicationName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("url: '/icon.svg'");
    expect(layout).toContain("type: 'image/svg+xml'");
    expect(existsSync(iconPath)).toBe(true);
    expect(existsSync(manifestPath)).toBe(true);
  });

  it('openGraph tiếng Việt vi_VN, có ảnh biểu tượng kèm alt có dấu', () => {
    expect(layout).toContain('openGraph:');
    expect(layout).toContain("locale: 'vi_VN'");
    expect(layout).toContain("siteName: 'Viet HIS — Base HOSP'");
    expect(layout).toContain("alt: 'Biểu tượng Viet HIS — Base HOSP'");
    // Không bịa tên miền/tên bệnh viện thật trong metadata chia sẻ.
    expect(layout).not.toMatch(/openGraph:[\s\S]*?url:\s*'https?:/);
  });

  it('themeColor ở viewport, không khóa zoom (WCAG 1.4.4 giữ nguyên)', () => {
    expect(layout).toContain("themeColor: '#073b5c'"); // dot-3335 ocean
    expect(layout).not.toMatch(/maximumScale\s*:/);
    expect(layout).not.toMatch(/userScalable\s*:/);
    expect(layout).toContain('<html lang="vi"'); // dot-3327 thêm className biến font
    expect(layout).toContain('robots: { index: false, follow: false }');
  });
});

describe('dot-3039 manifest.webmanifest', () => {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

  it('tên/mô tả tiếng Việt có dấu, lang vi-VN, màu nhất quán layout', () => {
    expect(manifest.name).toBe('Base HOSP — Quản trị bệnh viện | Viet HIS');
    expect(manifest.short_name).toBe('Base HOSP');
    expect(manifest.description).toContain('quản trị bệnh viện');
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.theme_color).toBe('#073B5C'); // dot-3342 ocean
    expect(manifest.background_color).toBe('#F4F9FC'); // dot-3342 ocean
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
  });

  it('icons: SVG + PNG 192/512 + maskable 512 (dot-3115)', () => {
    expect(manifest.icons).toEqual([
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ]);
  });
});

describe('dot-3039 icon.svg chung Viet HIS', () => {
  const svg = readFileSync(iconPath, 'utf8');

  it('có title/desc tiếng Việt có dấu cho công nghệ hỗ trợ', () => {
    expect(svg).toContain('<title id="title">Biểu tượng Viet HIS — Base HOSP</title>');
    expect(svg).toContain('Dấu thập y tế');
    expect(svg).toContain('role="img"');
  });

  it('tự chứa: không tham chiếu ngoài, không script, màu chủ đạo khớp', () => {
    expect(svg).toContain('viewBox="0 0 512 512"');
    expect(svg).toContain('fill="#073b5c"'); // dot-3342 ocean
    expect(svg).not.toContain('#0f766e');
    expect(svg).toContain('trên nền xanh biển đậm');
    expect(svg).not.toMatch(/<script|href=|url\(|@import/);
    // Biểu tượng chung: không ghi tên bệnh viện cụ thể nào.
    expect(svg).not.toMatch(/Bệnh viện [A-ZÀ-Ỹ]/);
  });
});
