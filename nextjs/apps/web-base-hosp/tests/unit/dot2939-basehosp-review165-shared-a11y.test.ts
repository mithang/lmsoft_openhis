import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2939 (review165 slice6, shared controls a11y web-base-hosp).
 * Planning/audit tại base 4144ac0a8, phạm vi src/components/* trừ
 * Shell/UserSelector/tree/shared checkbox/CommonLibraryTabs:
 * - 44px: mọi button/input/select/link/AppButton đều có
 *   min-h-[44px] (trực tiếp, qua btnCls/btnGhostCls/inputCls, hoặc
 *   AppButton dùng chung) TRỪ ô tìm DiagnoseLookup (py-3/text-lg
 *   ~54px hiện tại nhưng không có bảo đảm 44px tường minh).
 * - focus-visible: globals.css :focus-visible outline toàn portal +
 *   forced-colors Highlight, không sửa lại.
 * - aria-label: input/select đều có label/aria-label; nút dòng
 *   Orgs/SystemApps/Catalog/BaseCrud + link chi tiết đã gắn định
 *   danh (dot-2655). Defect thật còn lại (senior tự approve):
 *   1. SysDictionary nút dòng "Xem mục" trùng tên mọi dòng, không
 *      phân biệt loại từ điển (cùng họ dot-2655 chưa quét tới).
 *   2. DiagnoseLookup ô tìm thiếu min-h-[44px] tường minh.
 *   3. BaseCrudClient phân trang panel quyền ủy quyền trùng tên
 *      "Trang trước/sau" với phân trang danh sách chính khi panel
 *      mở đồng thời (nav landmark khác nhau nhưng tên nút trùng).
 * Residual: checkbox 24px thuộc slice1, screen-reader thật BLOCKED
 * trong VM, live boundingBox do web-checker; X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const sysDict = read('src/components/SysDictionary.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const baseCrud = read('src/components/BaseCrudClient.tsx');

describe('dot2939 audit: shared controls nền đã cứng giữ nguyên', () => {
  it('mọi component trong phạm vi: control không checkbox đều có 44px tường minh', () => {
    const skip = new Set(['Shell.tsx', 'CommonLibraryTabs.tsx', 'ItemsDataByType.tsx']);
    const files = readdirSync(join(appRoot, 'src/components')).filter(
      (n) => n.endsWith('.tsx') && !skip.has(n),
    );
    expect(files.length).toBeGreaterThan(20);
    const offenders: string[] = [];
    for (const name of files) {
      const src = read(`src/components/${name}`);
      for (const m of src.matchAll(/<(button|input|select|textarea|a|Link|AppButton)\b/g)) {
        let depth = 0;
        let i = m.index;
        while (i < src.length) {
          if (src[i] === '{') depth += 1;
          else if (src[i] === '}') depth -= 1;
          else if (src[i] === '>' && depth === 0) break;
          i += 1;
        }
        const tag = src.slice(m.index, i + 1);
        if (tag.includes('checkbox')) continue;
        const ok =
          tag.includes('min-h-[44px]') ||
          m[1] === 'AppButton' ||
          /\b(btnCls|btnGhostCls|inputCls)\b/.test(tag);
        if (!ok) offenders.push(`${name}:${src.slice(0, m.index).split('\n').length}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('focus-visible toàn portal giữ nguyên (globals, ngoài phạm vi sửa)', () => {
    const globals = read('src/app/globals.css');
    expect(globals).toContain(':focus-visible');
    expect(globals).toContain('forced-colors: active');
  });
});

describe('dot2939 fix 1: SysDictionary nút dòng phân biệt loại', () => {
  it('nút Xem mục có aria-label gắn loại từ điển của dòng', () => {
    expect(sysDict).toContain('aria-label={`Xem mục của loại ${row.type.trim()}`}');
    expect(sysDict).toContain('data-testid={`tu-dien-open-${row.type.trim()}`}');
  });
});

describe('dot2939 fix 2: DiagnoseLookup ô tìm 44px tường minh', () => {
  it('input chan-doan-search-input có min-h-[44px]', () => {
    const idx = diagnose.indexOf('id="chan-doan-search-input"');
    expect(idx).toBeGreaterThan(-1);
    expect(diagnose.slice(idx, idx + 600)).toContain('min-h-[44px]');
  });
});

describe('dot2939 fix 3: phân trang quyền ủy quyền phân biệt tên', () => {
  it('nút qx prev/next có aria-label riêng, nút chính giữ nguyên', () => {
    expect(baseCrud).toContain('aria-label="Trang trước quyền ủy quyền thuốc"');
    expect(baseCrud).toContain('aria-label="Trang sau quyền ủy quyền thuốc"');
    expect(baseCrud).toContain('aria-label="Phân trang quyền ủy quyền thuốc"');
    expect(baseCrud).toContain('aria-label={`Phân trang danh sách ${config.title}`}'); // dot-2948
  });
});
