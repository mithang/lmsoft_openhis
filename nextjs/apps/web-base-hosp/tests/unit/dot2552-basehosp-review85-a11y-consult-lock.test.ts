import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2552 (review85 X-21 residual consult/keyboard/contrast): khóa
 * defect a11y thật audit tại base cef7a4d77 (68 page, 126 tsx).
 *
 * Audit: 24 khung overflow-x-auto cục bộ chưa tabIndex/role=region
 * (dot-2542 chỉ sửa 9 component dùng chung) — bảng phòng khám
 * ConsultClient không có phần tử focusable nào trong bảng nên cuộn
 * dọc/ngang không tới được bằng bàn phím (WCAG 2.1.1); 2 tr onClick
 * (AntibioticTypeClient chọn dòng, CombinationClient tra BHYT) không
 * có đường bàn phím, Antibiotic còn aria-selected trên tr không role;
 * text-slate-400 tương phản 2,56:1 trên trắng (< 4,5:1 WCAG 1.4.3).
 *
 * Senior UI/UX tự approve (report r85 slice1): mẫu NHS design system
 * + WCAG 2.2 — khung cuộn bảng là region có tên (caption/heading sẵn
 * có) + tabIndex 0 + focus-visible toàn cục dot-2542; chọn dòng bằng
 * nút thật ở ô đầu (tiền lệ nút mã khoa ConsultClient), giữ click
 * dòng cho chuột, không đổi nhãn/cột/nghiệp vụ. Phạm vi disjoint:
 * không Shell.tsx, không file authz (Role/ModuleButton/SystemApps/
 * OrganizeLookup) và data-count (page/VisitNumChart) của slice khác —
 * 8 khung cuộn còn lại ở các file đó là residual ghi trong ma trận.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

// File slice này sửa: mọi khung cuộn ngang trong các file này phải là
// region tới được bằng bàn phím và có tên.
const FIXED_FILES = [
  'src/app/he-thong/tu-van/ConsultClient.tsx',
  'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx',
  'src/app/to-chuc/to-hop/CombinationClient.tsx',
  'src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx',
  'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
  'src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx',
  'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
  'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
  'src/app/to-chuc/du-an/ProjectMxClient.tsx',
  'src/components/DiagnoseLookup.tsx',
  'src/components/OrgsClient.tsx',
];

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

function luminance(hex: string): number {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((x) =>
    x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot2552 X-21 khung cuộn bảng tới được bằng bàn phím', () => {
  it('mọi overflow-x-auto/overflow-auto trong file đã sửa có tabIndex+role region+tên', () => {
    const lacking: string[] = [];
    let total = 0;
    for (const rel of FIXED_FILES) {
      const src = read(rel);
      // Thẻ div một dòng; [^>] vỡ với `=>` trong aria-label động.
      for (const m of src.matchAll(/<div\b[^\n]*>/g)) {
        if (!/overflow-(?:x-)?auto/.test(m[0])) continue;
        total += 1;
        const named = /aria-(?:label|labelledby)=(?:\{[^}]+\}|"[^"]+")/.test(m[0]);
        if (!m[0].includes('tabIndex={0}') || !m[0].includes('role="region"') || !named) {
          lacking.push(`${rel}: ${m[0].replace(/\s+/g, ' ')}`);
        }
      }
    }
    expect(total).toBeGreaterThanOrEqual(12); // mẫu 3 bỏ khung cuộn thừa
    expect(lacking).toEqual([]);
  });

  it('ConsultClient: 2 bảng region theo heading, min-w mobile, loading role=status', () => {
    const src = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(src).toContain('aria-labelledby="consult-dept-heading"');
    expect(src).toContain('aria-labelledby="consult-room-heading"');
    // dot-2572: +1 region khung cuộn dọc danh sách chuyên gia (2 bảng + 1 danh sách)
    // dot-2752: +1 region board khoa luôn mounted (đích aria-controls nút Tìm/Tải lại)
    expect((src.match(/role="region"/g) ?? []).length).toBe(4);
    expect((src.match(/min-w-\[560px\]/g) ?? []).length).toBe(2);
    expect((src.match(/role="status"/g) ?? []).length).toBeGreaterThanOrEqual(4);
  });
});

describe('dot2552 X-21 chọn dòng bằng bàn phím', () => {
  it('AntibioticTypeClient: nút tên phân loại aria-pressed, bỏ aria-selected vô hiệu', () => {
    const src = read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
    expect(src).not.toContain('aria-selected');
    expect(src).toContain('aria-pressed={selected?.Id === row.Id}');
    expect(src).toMatch(/<button[\s\S]{0,300}e\.stopPropagation\(\);[\s\S]{0,80}onSelect\(row\);/);
  });

  it('CombinationClient: ô đầu là nút chọn dòng khi có onRowClick', () => {
    const src = read('src/app/to-chuc/to-hop/CombinationClient.tsx');
    expect(src).toMatch(/onRowClick \? \(\s*<button/);
    expect(src).toMatch(/e\.stopPropagation\(\);[\s\S]{0,80}onRowClick\(row, i, cellText\);/);
  });
});

describe('dot2552 X-21 tương phản chữ', () => {
  it('không text slate/gray 300/400 ngoài residual ModuleButton/Shell; slate-500 đạt 4,5:1', () => {
    // ModuleButtonClient (authz, slice khác) còn 1 text-slate-400 —
    // residual ghi ma trận; Shell.tsx ngoài phạm vi worker.
    const hits: string[] = [];
    for (const f of tsxFiles(join(appRoot, 'src'))) {
      const rel = relative(appRoot, f);
      if (rel.endsWith('/Shell.tsx') || rel.endsWith('/ModuleButtonClient.tsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/text-(?:slate|gray|zinc|neutral)-(?:300|400)\b/g)) {
        hits.push(`${rel}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
    // Tailwind slate-400 #94a3b8 = 2,56:1 (fail), slate-500 #64748b
    // = 4,76:1 trên trắng (pass AA chữ thường).
    expect(contrast('94a3b8', 'ffffff')).toBeLessThan(4.5);
    expect(contrast('64748b', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('475569', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});
