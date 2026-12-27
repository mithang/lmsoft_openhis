import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { permissionTreeKeyAction } from '@/app/to-chuc/vai-tro/PermissionTree';

/**
 * dot-2916 (review162 slice3, X-21 keyboard/aria còn lại):
 * senior tự approve (quy trình 6 bước, APG tree/disclosure +
 * GOV.UK/NHS + WCAG 2.2 AA). Đo thật trên base 7b7cdbe0e
 * (129 tsx, loại Shell.tsx + UserSelectorDialog slice2):
 * - name rỗng: 199 button + 12 link, 0 thiếu tên (3 ứng viên
 *   thô đều có text qua biểu thức); 103 input/29 select/6
 *   textarea, ứng viên duy nhất là checkbox/select BaseCrud
 *   bọc trong <label> nên có tên; icon-only (nội dung chỉ ký
 *   tự ▸/▾…) đều có aria-label. Không sửa thừa, khóa audit.
 * - skip-link: chỉ Shell (66/68 page) có; trang ngoài Shell
 *   (login/đổi mật khẩu/403/404/500) không có khối nav lặp lại
 *   và đều có đúng 1 <main> — 2.4.1 đạt bằng landmark, không
 *   thêm skip-link giả. Khóa số <main> mỗi bề mặt độc lập.
 * - tree: ItemsDataByType đã đủ Arrow (dot-2905); cây còn lại
 *   duy nhất ngoài UserSelector (slice2) là PermissionTree
 *   (vai trò/phân quyền/chi tiết) — chỉ Tab qua từng nút thu
 *   nhánh + từng checkbox, không Arrow/Home/End. Vá handler
 *   theo APG tree (Down/Up/Home/End di chuyển, Right mở nhánh
 *   hoặc tới con đầu, Left thu nhánh hoặc về cha), giữ nguyên
 *   ngữ nghĩa checkbox + Tab order + nghiệp vụ tích cha/con.
 * - DynamicMenuNav: cấp menu chỉ là thụt lề thị giác (div/p),
 *   screen reader đọc phẳng, không biết nhóm/con. Vá ul/li
 *   lồng nhau, giữ nguyên class/href/aria-current.
 * - focus-visible: globals đã có outline; nhưng 20 chỗ
 *   outline-none + focus:ring (box-shadow) mất hẳn trong
 *   forced-colors (Windows HC) -> không thấy focus. Vá media
 *   forced-colors khôi phục outline Highlight, specificity
 *   thắng utility outline-none/focus:outline-none.
 * X-21 giữ PARTIAL: live keyboard/ariaSnapshot + screen-reader
 * thật thuộc web-checker, không tự promote.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const tree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
const nav = read('src/components/DynamicMenuNav.tsx');
const globals = read('src/app/globals.css');
const matrix = read('docs/a11y-responsive-matrix.md');

const rows = [
  { id: 'a', depth: 0, hasChildren: true },
  { id: 'a1', depth: 1, hasChildren: true },
  { id: 'a1x', depth: 2, hasChildren: false },
  { id: 'a2', depth: 1, hasChildren: false },
  { id: 'b', depth: 0, hasChildren: false },
];

describe('dot2916 X-21 PermissionTree Arrow/Home/End (APG tree)', () => {
  it('Down/Up/Home/End di chuyển trong dòng đang hiện, kẹp hai đầu', () => {
    expect(permissionTreeKeyAction(rows, new Set(), 0, 'ArrowDown')).toEqual({
      type: 'focus',
      index: 1,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 4, 'ArrowDown')).toEqual({
      type: 'focus',
      index: 4,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 0, 'ArrowUp')).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 3, 'Home')).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 1, 'End')).toEqual({
      type: 'focus',
      index: 4,
    });
  });

  it('focus đang ở vùng cuộn (chưa vào dòng): Down/Home vào dòng đầu, End dòng cuối', () => {
    expect(permissionTreeKeyAction(rows, new Set(), -1, 'ArrowDown')).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(permissionTreeKeyAction(rows, new Set(), -1, 'End')).toEqual({
      type: 'focus',
      index: 4,
    });
    expect(permissionTreeKeyAction(rows, new Set(), -1, 'ArrowRight')).toBeNull();
  });

  it('Right: nhánh đang thu thì mở, đang mở tới con đầu, lá không làm gì', () => {
    expect(permissionTreeKeyAction(rows, new Set(['a']), 0, 'ArrowRight')).toEqual({
      type: 'expand',
      id: 'a',
    });
    expect(permissionTreeKeyAction(rows, new Set(), 0, 'ArrowRight')).toEqual({
      type: 'focus',
      index: 1,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 2, 'ArrowRight')).toBeNull();
    expect(permissionTreeKeyAction(rows, new Set(), 4, 'ArrowRight')).toBeNull();
  });

  it('Left: nhánh đang mở thì thu, còn lại về cha gần nhất, gốc lá không làm gì', () => {
    expect(permissionTreeKeyAction(rows, new Set(), 1, 'ArrowLeft')).toEqual({
      type: 'collapse',
      id: 'a1',
    });
    expect(permissionTreeKeyAction(rows, new Set(['a1']), 1, 'ArrowLeft')).toEqual({
      type: 'focus',
      index: 0,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 2, 'ArrowLeft')).toEqual({
      type: 'focus',
      index: 1,
    });
    expect(permissionTreeKeyAction(rows, new Set(), 4, 'ArrowLeft')).toBeNull();
  });

  it('phím khác / cây rỗng không cướp phím', () => {
    expect(permissionTreeKeyAction(rows, new Set(), 0, 'Tab')).toBeNull();
    expect(permissionTreeKeyAction(rows, new Set(), 0, ' ')).toBeNull();
    expect(permissionTreeKeyAction([], new Set(), -1, 'ArrowDown')).toBeNull();
  });

  it('handler gắn vùng cây, bỏ qua tổ hợp phím tắt, giữ aria-expanded/checkbox cũ', () => {
    expect(tree).toContain('onKeyDown={onTreeKeyDown}');
    expect(tree).toContain('e.ctrlKey || e.metaKey || e.altKey');
    expect(tree).toContain('data-permission-row={index}');
    expect(tree).toContain('data-permission-check=""');
    expect(tree).toContain('data-permission-toggle=""');
    expect(tree).toContain('aria-expanded={!isCollapsed}');
    expect(tree).toContain('Dùng phím mũi tên');
  });
});

describe('dot2916 X-21 DynamicMenuNav cấp menu cho screen reader', () => {
  it('ul/li lồng nhau thay div phẳng, giữ href/aria-current/nhãn nhóm', () => {
    expect(nav).toContain('<ul className={`flex flex-col gap-1 ${depth > 0 ? \'pl-3\' : \'\'}`}>');
    expect(nav).toContain('<li key={item.id}>');
    expect(nav).toContain('aria-current={active ? \'page\' : undefined}');
    expect(nav).not.toContain('<div key={item.id}>');
  });
});

describe('dot2916 X-21 focus-visible trong forced-colors', () => {
  it('globals khôi phục outline Highlight thắng outline-none/ring box-shadow', () => {
    expect(globals).toContain('@media (forced-colors: active)');
    expect(globals).toContain('html body :focus-visible');
    expect(globals).toContain('outline: 2px solid Highlight');
  });
});

describe('dot2916 X-21 audit name rỗng/icon-only/skip-link đo trên code', () => {
  const tsxFiles: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.tsx')) tsxFiles.push(p);
    }
  };
  walk(join(root, 'src'));
  const scoped = tsxFiles.filter(
    (p) => !p.endsWith('Shell.tsx') && !p.endsWith('UserSelectorDialog.tsx'),
  );

  it('không button icon-only (chỉ ký tự) thiếu aria-label/title', () => {
    const symbolOnly = /^[\s×✕✖‹›«»+\-−▾▸▼▶▲◀↑↓←→•·…/|]+$/;
    const offenders: string[] = [];
    for (const p of scoped) {
      const src = readFileSync(p, 'utf8');
      for (const m of src.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
        const [, attrs, inner] = m;
        if (attrs.includes('aria-label') || attrs.includes('title=')) continue;
        const text = inner
          .replace(/<[^>]+>/g, ' ')
          .replace(/\{[^{}]*\}/g, ' ')
          .trim();
        if (text && symbolOnly.test(text)) offenders.push(`${p}: ${text}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('bề mặt ngoài Shell mỗi trang đúng 1 main (landmark thay skip-link)', () => {
    for (const rel of [
      'src/components/LoginForm.tsx',
      'src/app/doi-mat-khau/page.tsx',
      'src/app/forbidden.tsx',
      'src/app/not-found.tsx',
      'src/app/error.tsx',
      'src/app/global-error.tsx',
    ]) {
      expect(read(rel).match(/<main\b/g)).toHaveLength(1);
    }
  });

  it('số đo audit + residual khóa trong a11y matrix, X-21 giữ PARTIAL', () => {
    expect(matrix).toContain('dot-2916 (review162 slice3');
    expect(matrix).toContain('199 button');
    expect(matrix).toContain('forced-colors');
    expect(matrix).toContain('X-21 giữ PARTIAL');
  });
});
