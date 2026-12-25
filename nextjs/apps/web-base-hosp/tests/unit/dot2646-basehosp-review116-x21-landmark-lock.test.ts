import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2646 (review116 X-21, slice2): audit aria/focus/landmark các
 * họ còn thiếu trong client src/app/** (trừ Shell.tsx parent và
 * BaseCrudClient.tsx slice1). Senior UI/UX tự approve:
 * 1. Landmark: 31 <section> client, 10 panel có h2 nhưng chưa tên
 *    (MedicineBhyt/Report/ProductUnit/Gzyb×2/WardHead/Agri/
 *    ProjectMx/ModuleButton×2) — nay aria-labelledby trỏ id h2 sẵn
 *    có (tiền lệ Consult/DeptWard, WCAG 1.3.1/2.4.6), không đổi
 *    nhãn nhìn thấy/nghiệp vụ.
 * 2. Cấp cây chỉ bằng thụt lề paddingLeft ở 5 họ (Report/
 *    OrganizeLookup/UserSelectorDialog/UserSelectorTree/
 *    PermissionTree) — trình đọc màn hình nghe danh sách phẳng;
 *    nay chữ sr-only "Cấp N:" trước tên nút/nhãn checkbox (1.3.1).
 * 3. 4 lỗi trần text-red-700 (MedicineBhyt/ProductUnit/WardHead/
 *    Agri; quét dot-2572 chỉ bắt hộp bg-red-50) nay role="alert"
 *    (4.1.3); 8 dòng đếm đổi sau lọc/tích (ProductUnit/WardHead/
 *    Agri, PermissionTree, ModuleButton, legend DeptWard/User/
 *    Staff Relations) nay aria-live="polite" chỉ bọc phần đếm.
 * Residual: Shell aside region (parent), live 136 lượt desktop/
 * mobile + screen-reader thật thuộc web-checker — X-21 PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.tsx')) out.push(relative(appRoot, p));
  }
  return out.sort();
}

const clientFiles = walk(join(appRoot, 'src/app')).filter((p) =>
  read(p).slice(0, 200).includes('use client'),
);

/** Thẻ JSX mở tại vị trí i (bỏ qua > trong chuỗi/{…}). */
function openTag(src: string, i: number): string {
  let depth = 0;
  let quote: string | null = null;
  for (let j = i; j < src.length; j += 1) {
    const c = src[j];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '>' && depth === 0) return src.slice(i, j + 1);
  }
  return src.slice(i);
}

describe('dot-2646 X-21 landmark/aria client src/app', () => {
  it('mọi section client có tên landmark, labelledby trỏ id thật trong file', () => {
    let total = 0;
    const unnamed: string[] = [];
    const dangling: string[] = [];
    for (const f of clientFiles) {
      const src = read(f);
      for (const m of src.matchAll(/<section(?=[\s>])/g)) {
        total += 1;
        const tag = openTag(src, m.index);
        if (!/aria-(label|labelledby)=/.test(tag)) unnamed.push(`${f}: ${tag}`);
        const ref = tag.match(/aria-labelledby="([^"]+)"/)?.[1];
        if (ref && !src.includes(`id="${ref}"`)) dangling.push(`${f}: ${ref}`);
      }
    }
    // dot-2658: +4 section preview chọn-dòng (WardHead/
    // MedicineBhyt FillPreview/ProductUnit/Agri), đều có tên.
    expect(total).toBe(35);
    expect(unnamed).toEqual([]);
    expect(dangling).toEqual([]);
  });

  it('cấp cây 5 họ paddingLeft có chữ sr-only Cấp N trước tên', () => {
    const cases: [string, string[]][] = [
      ['src/app/he-thong/bao-cao/ReportClient.tsx', ['Cấp {row.depth + 1}:']],
      ['src/app/to-chuc/OrganizeLookup.tsx', ['Cấp {depth + 1}:']],
      [
        'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx',
        ['Cấp {depth + 1}:', 'Cấp {depth + 1}:'],
      ],
      [
        'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx',
        ['Cấp {depth + 1}:', 'Cấp {depth + 1}:'],
      ],
      ['src/app/to-chuc/vai-tro/PermissionTree.tsx', ['Cấp {node.depth + 1}:']],
    ];
    for (const [f, needles] of cases) {
      const src = read(f);
      expect(src, f).toContain('paddingLeft');
      const found = src.match(/<span className="sr-only">Cấp \{[^}]+\}: <\/span>/g) ?? [];
      expect(found.length, f).toBe(needles.length);
      for (const n of needles) expect(src, f).toContain(n);
    }
    // Không họ paddingLeft theo depth nào khác trong client src/app bị sót.
    const depthFiles = clientFiles.filter((f) =>
      /paddingLeft: `[^`]*depth/.test(read(f)),
    );
    expect(depthFiles.sort()).toEqual(cases.map(([f]) => f).sort());
  });

  it('không còn lỗi trần text-red-700 chưa role=alert trong client', () => {
    const bare: string[] = [];
    for (const f of clientFiles) {
      const src = read(f);
      if (src.includes('<p className="mt-2 text-sm text-red-700">{error}</p>')) {
        bare.push(f);
      }
    }
    expect(bare).toEqual([]);
    for (const f of [
      'src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx',
      'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
      'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
      'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
    ]) {
      expect(read(f), f).toContain(
        '<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>',
      );
    }
  });

  it('8 dòng đếm lọc/tích có aria-live polite chỉ bọc phần đếm', () => {
    const snippets: [string, string][] = [
      [
        'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx',
        '<p className="text-sm text-slate-600" aria-live="polite">',
      ],
      [
        'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx',
        '<p className="text-sm text-slate-600" aria-live="polite">',
      ],
      [
        'src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx',
        '<p className="text-sm text-slate-600" aria-live="polite">',
      ],
      [
        'src/app/to-chuc/vai-tro/PermissionTree.tsx',
        'Đã chọn {checked.length}/{nodes.length} quyền.',
      ],
      [
        'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx',
        'Đã chọn {selectedOrgs.length}/{orgs.options.length} cơ sở.',
      ],
      [
        'src/app/to-chuc/khoa-phong/DeptWardClient.tsx',
        '<span aria-live="polite">({selected.length}/{ward.options.length} đã chọn)</span>',
      ],
      [
        'src/app/to-chuc/nguoi-dung/UserRelationsClient.tsx',
        '<span aria-live="polite">({selected.length}/{state.options.length} đã chọn)</span>',
      ],
      [
        'src/app/to-chuc/nhan-vien/StaffRelationsClient.tsx',
        '<span aria-live="polite">({selected.length}/{state.options.length} đã chọn)</span>',
      ],
    ];
    for (const [f, needle] of snippets) {
      const src = read(f);
      expect(src, f).toContain(needle);
      // Phần đếm phải nằm trong/tại phần tử aria-live, không chỉ có mặt.
      const at = src.indexOf(needle);
      const window = src.slice(Math.max(0, at - 200), at + needle.length);
      expect(window, f).toContain('aria-live="polite"');
    }
  });

  it('docs ghi dot-2646 trung thực, registry live vẫn 0/136, X-21 PARTIAL', () => {
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2646 (review116 slice2');
    expect(matrix).toContain('X-21 giữ PARTIAL, không tự promote');
    const registry = read('docs/x21-live-coverage.md');
    expect(registry).toContain('Cập nhật dot-2646');
    expect(registry).toContain('0/136');
    expect(registry).toContain('X-21 giữ PARTIAL');
  });
});
