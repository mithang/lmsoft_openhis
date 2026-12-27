import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2572 (review91 X-21 a11y/responsive phần còn lại ngoài Shell):
 * đóng residual đếm tĩnh ghi ở dot-2569 (32 lỗi bg-red-50 + 41
 * "Đang tải" chưa role, checkbox 16px ở họ relations/auth) + khung
 * overflow-y-auto chưa tới được bằng bàn phím + thông báo thành công
 * bg-teal-50 chưa role="status".
 *
 * Planning/Review (senior tự approve): chuẩn WCAG 2.2 AA 4.1.3 Status
 * Messages (lỗi động role="alert", tải/thành công role="status" như
 * NHS/GOV.UK design system dùng live region cho thông báo không đổi
 * focus), 2.5.8 target ≥24px, 2.1.1 khung cuộn dọc phải focus được
 * (region có tên theo legend/heading sẵn có, mẫu dot-2556/2569).
 * Không đổi nhãn nhìn thấy/nghiệp vụ/flow; nhãn region lấy nguyên văn
 * legend/tiêu đề sẵn có. "Đang tải" trong <td> bọc <span
 * role="status"> để không ghi đè vai trò ô bảng.
 *
 * Phạm vi quét: toàn src/**\/*.tsx trừ Shell.tsx (parent), trừ họ đã
 * khóa dot-2569 (ModuleButton/tablist/dialog/tree: ModuleButtonClient,
 * CommonLibraryTabs, CombinationClient, WardBedClient, RoleUsersPanel,
 * UserSelectorDialog, ItemsDataByType) và file cây (PermissionTree,
 * UserSelectorTree, PermissionTreeClient) — residual các file đó ghi
 * trong docs/a11y-responsive-matrix.md, không tự mở rộng slice.
 * Loại trừ có lý do: <section> xác nhận xóa bg-red-50 có aria-label
 * riêng (region tương tác, không phải status message); hover:bg-*
 * không phải hộp thông báo; "Đang tải" là nhãn nút bận (button disabled),
 * <option>, prop label của LoadingState (component đã role="status"
 * ở @his-next/ui-web), chuỗi trong biểu thức của nút.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const srcRoot = join(appRoot, 'src');

const EXCLUDED = new Set([
  'Shell.tsx',
  'ModuleButtonClient.tsx',
  'CommonLibraryTabs.tsx',
  'CombinationClient.tsx',
  'WardBedClient.tsx',
  'RoleUsersPanel.tsx',
  'UserSelectorDialog.tsx',
  'ItemsDataByType.tsx',
  'PermissionTree.tsx',
  'UserSelectorTree.tsx',
  'PermissionTreeClient.tsx',
]);

function tsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...tsxFiles(full));
    else if (entry.name.endsWith('.tsx') && !EXCLUDED.has(entry.name)) out.push(full);
  }
  return out;
}

const files = tsxFiles(srcRoot).map((full) => ({
  rel: relative(appRoot, full),
  src: readFileSync(full, 'utf8'),
}));

/** Mọi thẻ mở JSX (kể cả nhiều dòng, className biểu thức lồng {}). */
function openingTags(src: string): { tag: string; index: number }[] {
  const tags: { tag: string; index: number }[] = [];
  const re = /<([a-z][a-zA-Z0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    let depth = 0;
    let i = m.index;
    for (; i < src.length; i += 1) {
      const ch = src[i];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0) break;
    }
    tags.push({ tag: src.slice(m.index, i + 1), index: m.index });
  }
  return tags;
}

function countNewlines(src: string, index: number): number {
  return src.slice(0, index).split('\n').length;
}

describe('dot2572 X-21 status messages toàn portal (trừ Shell/họ dot-2569/cây)', () => {
  it('quét đủ phạm vi: >100 file tsx, không Shell', () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.some((f) => f.rel.endsWith('Shell.tsx'))).toBe(false);
  });

  it('mọi hộp lỗi bg-red-50 có role alert/status (WCAG 4.1.3)', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, index } of openingTags(f.src)) {
        if (/^<(p|div|span)\b/.test(tag) && /(?:^|[\s"'])bg-red-50\b/.test(tag) && !/role=/.test(tag)) {
          bad.push(`${f.rel}:${countNewlines(f.src, index)} ${tag.replace(/\s+/g, ' ').slice(0, 120)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('mọi hộp thành công border-teal-200 bg-teal-50 (p/div) có role="status"', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, index } of openingTags(f.src)) {
        if (
          /^<(p|div)\b/.test(tag) &&
          tag.includes('border-teal-200') &&
          /(?:^|[\s"'])bg-teal-50\b/.test(tag) &&
          !tag.includes('role="status"')
        ) {
          bad.push(`${f.rel}:${countNewlines(f.src, index)} ${tag.replace(/\s+/g, ' ').slice(0, 120)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('mọi "Đang tải" hiển thị (p/span/td/div) nằm trong role="status"', () => {
    const bad: string[] = [];
    for (const f of files) {
      const tags = openingTags(f.src);
      let from = 0;
      for (;;) {
        const idx = f.src.indexOf('Đang tải', from);
        if (idx === -1) break;
        from = idx + 1;
        const before = f.src.slice(Math.max(0, idx - 60), idx);
        // nhãn nút bận / option / prop LoadingState: không phải status text
        if (/label="$/.test(before) || before.endsWith("'") || before.endsWith('`')) continue;
        const enclosing = [...tags].reverse().find((t) => t.index < idx && idx - t.index < 600);
        if (!enclosing) continue;
        const name = /^<([a-z]+)/.exec(enclosing.tag)?.[1];
        if (name === 'button' || name === 'option') continue;
        if (!enclosing.tag.includes('role="status"')) {
          bad.push(
            `${f.rel}:${countNewlines(f.src, idx)} <${name}> ${enclosing.tag.replace(/\s+/g, ' ').slice(0, 120)}`,
          );
        }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('dot2572 X-21 target ≥24px + khung cuộn dọc bàn phím', () => {
  it('mọi checkbox có class h-6 w-6 (24px, WCAG 2.5.8) hoặc h-11 w-11 (44px, dot-2923), không còn h-4 w-4', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, index } of openingTags(f.src)) {
        if (tag.startsWith('<input') && tag.includes('type="checkbox"') && !tag.includes('h-6 w-6') && !tag.includes('h-11 w-11')) {
          bad.push(`${f.rel}:${countNewlines(f.src, index)} ${tag.replace(/\s+/g, ' ').slice(0, 140)}`);
        }
      }
      if (f.src.includes('className="h-4 w-4"')) bad.push(`${f.rel}: còn h-4 w-4`);
    }
    expect(bad).toEqual([]);
  });

  it('mọi khung overflow-y-auto là region focus được có tên (WCAG 2.1.1)', () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const { tag, index } of openingTags(f.src)) {
        if (
          tag.includes('overflow-y-auto') &&
          // dot-2643: listbox popup của combobox APG (A183 dot-2638,
          // BaseCrudClient lookup) cuộn theo aria-activedescendant từ
          // ô nhập, không phải khung cuộn độc lập — gắn tabIndex/region
          // sẽ phá mẫu combobox; loại trừ đúng role=listbox có tên.
          !(tag.includes('role="listbox"') && tag.includes('aria-label')) &&
          !(tag.includes('tabIndex={0}') && tag.includes('role="region"') && tag.includes('aria-label'))
        ) {
          bad.push(`${f.rel}:${countNewlines(f.src, index)} ${tag.replace(/\s+/g, ' ').slice(0, 140)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
