import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3340 OCEAN SWEEP (chỉ trình bày): phần còn lại web-base-hosp
 * ngoài globals/Shell/DynamicMenu/login/home/BaseCrud/Catalog/
 * *Hero/WardBed — route client/component/css riêng (gồm
 * phan-quyen-premium.css, to-chuc-premium.css,
 * thanh-toan-premium.module.css) đổi teal/emerald/xanh lá chủ đạo
 * + gradient rực (violet/fuchsia/indigo/amber trang trí) sang xanh
 * biển nghiêm túc #003087/#003087/#003087, accent #003087 (chỉ
 * vạch/icon/chữ lớn), trắng/#F4F9FC. Mẫu 3 đợt 2: success/
 * warning về trắng/xanh biển đậm/slate, chỉ danger giữ đỏ.
 * Không đổi chức năng/API/id/testid/aria.
 */
const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

const EXCLUDED = new Set([
  'app/globals.css',
  'app/home-premium.module.css',
  'components/shell-premium.module.css',
  'components/Shell.tsx',
  'components/LoginForm.tsx',
  'components/CatalogClient.tsx',
  'app/page.tsx',
  'app/layout.tsx',
  'app/thanh-toan/giuong-benh/page.tsx',
]);

function scopeFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...scopeFiles(full));
      continue;
    }
    if (!/\.(tsx|ts|css)$/.test(name)) continue;
    const rel = relative(srcRoot, full);
    if (EXCLUDED.has(rel) || rel.startsWith('app/login/')) continue;
    if (/^(DynamicMenu|BaseCrud|WardBed)/.test(name) || name.endsWith('Hero.tsx')) continue;
    out.push(rel);
  }
  return out;
}

const files = scopeFiles(srcRoot);
const corpus = files.map((f) => readFileSync(join(srcRoot, f), 'utf8')).join('\n');

function luminance(hex: string): number {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('dot-3340 ocean sweep — route/client/component/css riêng', () => {
  it('không còn class teal/emerald/amber/green/cyan/violet/fuchsia/indigo/lime trong phạm vi', () => {
    expect(files.length).toBeGreaterThan(200);
    // Mẫu 3: emerald/amber/green hiển thị bằng 0 trong phạm vi
    // (alert lỗi thật DynamicMenuNav nằm ngoài corpus này).
    expect(corpus.match(/\b[a-z-]+-emerald-\d+/g) ?? []).toEqual([]);
    expect(corpus).not.toMatch(
      /\b[a-z-]+-(teal|cyan|violet|fuchsia|purple|indigo|lime|amber|green)-\d+/,
    );
    expect(corpus.toLowerCase()).not.toMatch(
      /#(?:fffbeb|fef3c7|fde68a|92400e|78350f|f59e0b|b45309|ecfdf5|a7f3d0|065f46|047857|059669)\b/,
    );
    expect(corpus).not.toMatch(/accent="(teal|emerald|amber|violet|indigo)"/);
  });

  it('không còn hex/rgba teal-emerald-gradient rực cũ', () => {
    expect(corpus).not.toMatch(
      /#0f766e|#115e59|#14b8a6|#0d9488|#5eead4|#99f6e4|#ccfbf1|#f0fdfa|#2dd4bf|#134e4a|#042f2e|#6366f1|#4f46e5|#a855f7|#0891b2|#06b6d4/i,
    );
    expect(corpus).not.toMatch(/rgba?\(\s*(13,\s*148,\s*136|45,\s*212,\s*191|4,\s*47,\s*46|20\s+184\s+166|15\s+118\s+110)/);
  });

  it('palette xanh biển có mặt ở CSS riêng + route/client tiêu biểu', () => {
    for (const css of [
      'src/app/to-chuc/phan-quyen/phan-quyen-premium.css',
      'src/app/to-chuc/to-chuc-premium.css',
      'src/app/thanh-toan/thanh-toan-premium.module.css',
    ]) {
      const text = read(css);
      expect(text).toContain('#003087');
      expect(text).not.toContain('linear-gradient');
    }
    expect(read('src/app/du-lieu-co-ban/DuLieuPremium.tsx')).toContain(
      'border-l-4 border-l-[#003087] bg-white',
    );
    expect(read('src/components/VisitNumChart.tsx')).toContain('stroke="#003087"');
    expect(read('src/components/VisitNumChart.tsx')).toContain('stroke="#003087"');
  });

  it('success/warning trắng-xanh mẫu 3, danger giữ đỏ', () => {
    const moduleButton = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    const successStart = moduleButton.indexOf('{message && (');
    expect(successStart).toBeGreaterThan(-1);
    const success = moduleButton.slice(
      successStart,
      moduleButton.indexOf('</p>', successStart),
    );
    expect(success).toContain('role="status"');
    expect(success).toContain('bg-white');
    expect(success).toMatch(/border-l-\[#003087\]|border-\[#003087\]/);
    expect(moduleButton).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:emerald|green|amber)-\d/,
    );
    const deptWard = read('src/app/to-chuc/khoa-phong/DeptWardClient.tsx');
    expect(deptWard).toMatch(
      /role="status" className="text-(?:\[#003087\]|slate-\d+)"/,
    );
    expect(deptWard).not.toMatch(/\btext-(?:green|emerald|amber)-\d/);
    const pq = read('src/app/to-chuc/phan-quyen/phan-quyen-premium.css');
    expect(pq).toContain('.pq-banner-ok');
    expect(pq).toContain('border-left: 5px solid #003087');
    expect(pq).toContain('.pq-warn');
    expect(pq).toMatch(
      /\.pq-swatch-partial \{\s*background: (?:#003087|#64748b|#475569|#334155);/,
    );
    expect(pq.toLowerCase()).not.toMatch(
      /#(?:fffbeb|fef3c7|92400e|78350f|b45309|ecfdf5|065f46|059669)\b/,
    );
    expect(read('src/app/to-chuc/to-hop/CombinationClient.tsx')).toContain('Dữ liệu giả ZZFAKE');
    expect(read('src/app/error.tsx')).toContain('border-t-red-800');
  });

  it('tương phản AA cho cặp chữ chính của palette', () => {
    // chữ trắng trên bậc nút/hero, chữ đậm trên nền sáng, chữ sáng trên hero đậm
    expect(contrast('#FFFFFF', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#E3F0F7', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#9CC6DE', '#003087')).toBeGreaterThanOrEqual(4.5);
    // accent chỉ vạch/icon/chữ lớn (>=3:1), không làm nền chữ nhỏ trắng
    expect(contrast('#003087', '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('#0f172a', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
