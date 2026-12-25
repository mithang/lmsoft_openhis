import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2649 (review117 X-21, slice2): residual landmark/aria-live/
 * aria-label sau dot-2646 (section client đã đủ tên). Audit tĩnh
 * toàn src/** trừ Shell.tsx (parent):
 * 1. 13 <form>: chỉ DiagnoseLookup có role="search"+aria-label,
 *    trang chủ có role="search" nhưng không tên, 11 form còn lại
 *    không tên landmark (form không tên không vào landmark list;
 *    nhiều form tìm kiếm không phân biệt được khi nhảy landmark —
 *    WCAG 1.3.1/2.4.6, tiền lệ DiagnoseLookup). Nay 12 form tìm
 *    kiếm role="search"+aria-label theo đúng đối tượng tìm; form
 *    đăng nhập + form tạo phòng khám thường chỉ aria-label
 *    (landmark form), không gán role search sai nghĩa.
 * 2. ItemsDataByType: <p> rỗng nằm trong role="tree" (con không
 *    hợp lệ của tree, trình đọc màn hình có thể bỏ qua) và số
 *    loại khớp lọc không live — nay trạng thái rỗng role="status"
 *    ngoài tree + dòng đếm sr-only aria-live="polite" (4.1.3).
 * 3. Dòng đếm tải async chưa live: NoticeCenter (nhóm/hộp tin),
 *    WardBedClient (khu/bệnh nhân + quan hệ khoa–khu) — nay
 *    aria-live="polite" chỉ bọc phần đếm (tiền lệ dot-2646).
 * Residual: Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 ghi nhận theo route —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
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

const srcFiles = walk(join(appRoot, 'src')).filter(
  (p) => !p.endsWith('components/Shell.tsx'),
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

function formTags(): { file: string; tag: string }[] {
  const out: { file: string; tag: string }[] = [];
  for (const file of srcFiles) {
    const src = read(file);
    for (const m of src.matchAll(/<form(?=[\s>])/g)) {
      out.push({ file, tag: openTag(src, m.index) });
    }
  }
  return out;
}

describe('dot-2649 X-21 form landmark + live counts', () => {
  it('mọi <form> ngoài Shell có tên landmark (aria-label/labelledby)', () => {
    const forms = formTags();
    expect(forms.length).toBe(13);
    const unnamed = forms.filter(
      (f) => !/aria-label=|aria-labelledby=/.test(f.tag),
    );
    expect(unnamed.map((f) => f.file)).toEqual([]);
  });

  it('11 form tìm kiếm role=search; đăng nhập + tạo phòng khám không gán search', () => {
    const forms = formTags();
    const search = forms.filter((f) => f.tag.includes('role="search"'));
    expect(search.length).toBe(11);
    const nonSearch = forms.filter((f) => !f.tag.includes('role="search"'));
    expect(nonSearch.map((f) => f.file).sort()).toEqual([
      'src/app/he-thong/tu-van/ConsultClient.tsx',
      'src/components/LoginForm.tsx',
    ]);
    // Tên landmark phân biệt được từng đối tượng tìm (không trùng).
    const labels = search.map((f) => /aria-label="([^"]+)"/.exec(f.tag)?.[1]);
    expect(new Set(labels).size).toBe(11);
  });

  it('ItemsDataByType: trạng thái rỗng ngoài role=tree + đếm lọc live', () => {
    const src = read('src/components/ItemsDataByType.tsx');
    expect(src).toContain(
      '<p role="status" className="mt-2 rounded-md border border-slate-200 p-2 text-sm text-slate-600">',
    );
    expect(src).toContain('Không có loại từ điển khớp từ khóa.');
    const treeStart = src.indexOf('role="tree"');
    const treeBlock = src.slice(treeStart, src.indexOf('</div>', treeStart));
    expect(treeBlock).not.toContain('Không có loại từ điển khớp từ khóa.');
    expect(src).toContain('aria-live="polite"');
    expect(src).toContain('{visible.length} loại từ điển khớp từ khóa');
  });

  it('NoticeCenter + WardBedClient: dòng đếm async aria-live polite', () => {
    const notice = read('src/components/NoticeCenter.tsx');
    expect(notice).toMatch(
      /<span aria-live="polite">\{res \? ` · \$\{groups\.length\} nhóm/,
    );
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('<span className="text-sm text-slate-600" aria-live="polite">');
    expect(ward).toMatch(
      /<span aria-live="polite">\(\{relationRows\.length\} dòng\)<\/span>/,
    );
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2649');
  });
});
