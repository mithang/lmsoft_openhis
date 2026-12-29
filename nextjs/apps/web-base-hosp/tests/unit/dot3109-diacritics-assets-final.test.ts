import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3109 slice3 diacritics/assets cuối web-base-hosp (portal
 * đầu tiên), base V2.2 4f1ae90da, tiếp dot-3094/dot-3103 (lệnh
 * user 2026-12-29: mọi nội dung tiếng Việt hiển thị phải có
 * dấu). Quy trình 6 bước: Planning (tái hiện tại base: khóa
 * dot-3094 FAIL 6 hit "ma trận" trong docs demo go/no-go
 * dot-3095/3099/3106 và khóa dot-3059 FAIL 2 hit "tuân thủ quy
 * trình"/"vệ tinh" trong docs/planning-kinh-doanh-dot3102.md;
 * quét lại dấu/CJK src/app + src/components + docs demo/kịch
 * bản + public; kiểm favicon/manifest/metadata; không đổi
 * identifier/key/route, không login/POST/build, 7 API tắt,
 * HO71 không đụng) -> Review (senior tự approve: "ma trận",
 * "tuân thủ quy", "vệ tinh" là chính tả đúng không dấu ở
 * ma/quy/tinh — sửa scanner bằng ngoại lệ cụm đúng có dấu,
 * không nới bộ cấm, dạng trần "ma tran"/"thu quy"/"ve tinh"
 * vẫn bị bắt và có assertion tự chứng minh ở dot-3094/dot-3059;
 * favicon.ico có file thật 16/32/48/64 nhưng metadata chỉ khai
 * icon.svg nên khai tường minh cho trình duyệt cũ) ->
 * Development (sửa violationsIn dot-3094 + dot-3059, khai
 * favicon trong metadata layout, thêm khóa này) -> Testing
 * (targeted dot3109 + dot3103 + dot3094 + dot3059 + dot3073 +
 * dot3078 + dot3039 + dot3050 + dot3055, eslint tệp sửa) ->
 * Review (0 CJK bề mặt quét, assets nhất quán, allowlist cũ
 * không stale) -> Publishing (commit cục bộ cho parent; không
 * merge/push/login/POST, HO71 không đụng).
 *
 * Residual, không bịa: thương hiệu "Viet HIS" chờ parent quyết
 * đổi đồng bộ; tên tổ chức mẫu CJK nằm ở dữ liệu DB demo, chờ
 * tên bệnh viện thật do user cấp — không sửa giả trong mã.
 */

const appRoot = join(__dirname, '..', '..');
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
}

describe('dot3109 diacritics/assets cuối web-base-hosp', () => {
  it('0 CJK trên src/app + src/components + docs demo/kịch bản + public', () => {
    const files: string[] = [];
    walk(join(appRoot, 'src/app'), files);
    walk(join(appRoot, 'src/components'), files);
    const prose = readdirSync(join(appRoot, 'docs'))
      .filter((n) => /^(demo|kich-ban)/.test(n) && n.endsWith('.md'))
      .map((n) => join(appRoot, 'docs', n));
    const assets = readdirSync(join(appRoot, 'public')).map((n) =>
      join(appRoot, 'public', n),
    );
    const scanned = [
      ...files.filter((p) => /\.(ts|tsx|css)$/.test(p)),
      ...prose,
      ...assets.filter((p) => /\.(svg|webmanifest)$/.test(p)),
    ];
    expect(scanned.length).toBeGreaterThan(190);
    expect(prose.length).toBeGreaterThanOrEqual(12);
    const hits: string[] = [];
    for (const p of scanned) {
      readFileSync(p, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (CJK.test(line)) {
            hits.push(`${relative(appRoot, p)}:${i + 1} ${line.trim().slice(0, 100)}`);
          }
        });
    }
    expect(hits).toEqual([]);
  }, 60000);

  it('docs demo dùng "ma trận" có dấu, không có dạng trần "ma tran"', () => {
    const prose = readdirSync(join(appRoot, 'docs'))
      .filter((n) => /^(demo|kich-ban)/.test(n) && n.endsWith('.md'))
      .sort();
    let correct = 0;
    const bare: string[] = [];
    for (const n of prose) {
      readFileSync(join(appRoot, 'docs', n), 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/\bma trận\b/i.test(line)) correct += 1;
          if (/\bma tran\b/i.test(line)) bare.push(`docs/${n}:${i + 1}`);
        });
    }
    // 6 dòng "ma trận" từng bị khóa dot-3094 bắt nhầm tại base.
    expect(correct).toBeGreaterThanOrEqual(6);
    expect(bare).toEqual([]);
  });

  it('public đủ đúng 7 asset, manifest có dấu và icon trỏ file thật', () => {
    // dot-3115: thêm PNG 192/512/maskable/apple-touch cho
    // iOS/PWA/OG không nhận SVG; khóa dot3115 kiểm PNG/middleware.
    expect(readdirSync(join(appRoot, 'public')).sort()).toEqual([
      'apple-touch-icon.png',
      'favicon.ico',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'manifest.webmanifest',
    ]);
    const manifest = JSON.parse(
      readFileSync(join(appRoot, 'public/manifest.webmanifest'), 'utf8'),
    ) as Record<string, unknown>;
    expect(manifest.lang).toBe('vi-VN');
    expect(manifest.dir).toBe('ltr');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(String(manifest.name)).toContain('Quản trị bệnh viện');
    expect(String(manifest.description)).toContain('quản trị bệnh viện');
    expect(String(manifest.description)).toContain('danh mục dùng chung');
    expect(manifest.theme_color).toBe('#0f766e');
    expect(manifest.background_color).toBe('#f8fafc');
    const icons = manifest.icons as Array<{
      src: string;
      type: string;
      purpose: string;
    }>;
    expect(icons).toEqual([
      { purpose: 'any', sizes: 'any', src: '/icon.svg', type: 'image/svg+xml' },
      { purpose: 'any', sizes: '192x192', src: '/icon-192.png', type: 'image/png' },
      { purpose: 'any', sizes: '512x512', src: '/icon-512.png', type: 'image/png' },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: '/icon-maskable-512.png',
        type: 'image/png',
      },
    ]);
    for (const icon of icons) {
      expect(existsSync(join(appRoot, 'public', icon.src)), icon.src).toBe(true);
    }
  });

  it('favicon.ico hợp lệ 16/32/48/64, mọi entry nằm trong file', () => {
    const ico = readFileSync(join(appRoot, 'public/favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(4);
    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entry = 6 + i * 16;
      sizes.push(ico[entry] || 256);
      expect(ico[entry + 1] || 256).toBe(ico[entry] || 256);
      const bytes = ico.readUInt32LE(entry + 8);
      const offset = ico.readUInt32LE(entry + 12);
      expect(bytes).toBeGreaterThan(0);
      expect(offset + bytes).toBeLessThanOrEqual(ico.length);
    }
    expect(sizes).toEqual([16, 32, 48, 64]);
  });

  it('metadata layout khai manifest + icon.svg + favicon.ico, nhất quán theme/lang', () => {
    const layout = readFileSync(join(appRoot, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("manifest: '/manifest.webmanifest'");
    expect(layout).toContain("url: '/icon.svg'");
    expect(layout).toContain("url: '/favicon.ico'");
    expect(layout).toContain("sizes: '16x16 32x32 48x48 64x64'");
    expect(layout).toContain("type: 'image/x-icon'");
    expect(layout).toContain("themeColor: '#0f766e'");
    expect(layout).toContain("locale: 'vi_VN'");
    expect(layout).toContain('<html lang="vi">');
    expect(layout).toContain('Quản trị bệnh viện');
    expect(layout).not.toMatch(CJK);

    const svg = readFileSync(join(appRoot, 'public/icon.svg'), 'utf8');
    expect(svg).toContain('Biểu tượng Viet HIS');
    expect(svg).toContain('quản trị bệnh viện');
    expect(svg).toContain('role="img"');
    expect(svg).not.toMatch(CJK);
  });
});
