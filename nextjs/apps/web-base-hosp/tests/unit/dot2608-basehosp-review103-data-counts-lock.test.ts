import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2608 (review103 X-36 data-counts, slice3): residual X-36 là
 * "chưa đối chiếu số dòng/mẫu từng danh mục live" (ma trận verify386).
 * Slice này KHÔNG login/không DB/không sửa src: lập
 * docs/data-counts-matrix.md inventory toàn bộ read allowlist
 * (base-actions.ts) + mọi listAction thật trong src, phân loại
 * read-count được/không theo kind paged/rows/row/any, ghi bằng
 * chứng counts mẫu đã có từ web-check r86/r98-r102 và residual
 * trung thực (chưa live từng danh mục, phạm vi org-session,
 * keyword/fixedParams, vendor 502 hiện Tổng 0).
 *
 * Nghiên cứu app tương tự + senior tự approve (Planning → Review):
 * đối chiếu dữ liệu danh mục HIS/master-data theo 3 lớp — tổng
 * records phía lưới, count DB cùng phạm vi tổ chức/bộ lọc, mẫu
 * khóa bản ghi — không so records với count thô toàn bảng (mẫu
 * thật: User grid 9 vs Sys_User 10, Role grid 8 vs Sys_Role 159).
 * Matrix chỉ là inventory + bằng chứng mẫu + residual; X-36 giữ
 * PARTIAL, không tự promote, không khai PASS toàn mục.
 *
 * Test khóa: quét src thật, mọi chỗ gọi listAction phải có dòng
 * trong matrix (action + file cùng một dòng bảng), mọi read
 * action allowlist phải xuất hiện trong matrix, số đếm phân loại
 * trong matrix khớp số quét thật, matrix không khai PASS toàn mục.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

function srcFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return srcFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** Mọi chỗ gọi listAction: 'X' thật trong src (file tương đối + action). */
function listActionOccurrences(): Array<{ file: string; action: string }> {
  const occ: Array<{ file: string; action: string }> = [];
  for (const path of srcFiles(join(appRoot, 'src'))) {
    const src = readFileSync(path, 'utf8');
    for (const m of src.matchAll(/listAction:\s*'([^']+)'/g)) {
      occ.push({ file: relative(appRoot, path), action: m[1] });
    }
  }
  return occ;
}

/** Read allowlist thật từ base-actions.ts: action -> kind. */
function readAllowlist(): Map<string, string> {
  const src = read('src/lib/base-actions.ts');
  const section = src.split('BASE_READ_ACTIONS')[1].split('BASE_WRITE_ACTIONS')[0];
  const map = new Map<string, string>();
  for (const m of section.matchAll(/'([A-Za-z0-9_]+)':\s*'(paged|rows|row|any)'/g)) {
    map.set(m[1], m[2]);
  }
  return map;
}

describe('dot-2608 review103 X-36 data-counts matrix lock', () => {
  it('guard đếm thật: listAction 54 chỗ gọi/47 duy nhất, allowlist đọc 170', () => {
    const occ = listActionOccurrences();
    expect(occ).toHaveLength(54);
    expect(new Set(occ.map((o) => o.action)).size).toBe(47);
    const allow = readAllowlist();
    expect(allow.size).toBe(170);
    const byKind = (kind: string) => [...allow.values()].filter((k) => k === kind).length;
    expect(byKind('paged')).toBe(58);
    expect(byKind('rows')).toBe(54);
    expect(byKind('row')).toBe(55);
    expect(byKind('any')).toBe(3);
    // 46/47 listAction là paged; ngoại lệ duy nhất Project_TreeViewdata rows.
    const nonPaged = [...new Set(occ.map((o) => o.action))].filter(
      (a) => allow.get(a) !== 'paged',
    );
    expect(nonPaged).toEqual(['Project_TreeViewdata']);
  });

  it('mọi chỗ gọi listAction có dòng trong matrix (action + file cùng dòng)', () => {
    const lines = read('docs/data-counts-matrix.md').split('\n');
    const missing = listActionOccurrences()
      .filter(
        ({ file, action }) =>
          !lines.some((line) => line.includes(action) && line.includes(file)),
      )
      .map(({ file, action }) => `${action} @ ${file}`);
    expect(missing).toEqual([]);
  });

  it('mọi read action allowlist (170) xuất hiện trong matrix, gồm 12 paged không qua listAction', () => {
    const matrix = read('docs/data-counts-matrix.md');
    const occActions = new Set(listActionOccurrences().map((o) => o.action));
    const missing = [...readAllowlist().keys()].filter((a) => !matrix.includes(a));
    expect(missing).toEqual([]);
    const pagedNoList = [...readAllowlist().entries()]
      .filter(([a, k]) => k === 'paged' && !occActions.has(a))
      .map(([a]) => a);
    expect(pagedNoList).toHaveLength(12);
    for (const action of pagedNoList) expect(matrix).toContain(action);
  });

  it('số đếm phân loại + bằng chứng mẫu r86/r98-r102 ghi trong matrix', () => {
    const matrix = read('docs/data-counts-matrix.md');
    for (const needle of [
      '54 chỗ gọi',
      '47 action duy nhất',
      'paged 58',
      'rows 54',
      'row 55',
      'any 3',
      'r86',
      'r98',
      'r99',
      'r100',
      'r101',
      'r102',
      '10,6,159,8,214,219,93,5854,1925,11,4',
    ]) {
      expect(matrix, `matrix thiếu ${needle}`).toContain(needle);
    }
  });

  it('matrix trung thực: X-36 giữ PARTIAL, không khai PASS toàn mục, residual rõ', () => {
    const matrix = read('docs/data-counts-matrix.md');
    expect(matrix).toContain('X-36 giữ PARTIAL');
    expect(matrix).toContain('không tự promote');
    expect(matrix).toContain('chưa đối chiếu số dòng/mẫu từng danh mục live');
    expect(matrix).toContain('org-session');
    // Không dòng verdict PASS cho X-36, không tiêu đề tuyên bố PASS.
    expect(matrix).not.toMatch(/\|\s*X-36\s*\|[^\n]*\|\s*PASS\s*\|/);
    expect(matrix).not.toMatch(/^#+[^\n]*X-36[^\n]*\bPASS\b/m);
    expect(matrix).not.toContain('X-36 PASS');
    expect(matrix).not.toContain('PASS toàn mục X-36');
  });
});
