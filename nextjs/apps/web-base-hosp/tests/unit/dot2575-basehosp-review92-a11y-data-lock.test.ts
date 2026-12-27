import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2575 (review92 X-21 a11y, slice3): đóng residual họ loại trừ
 * dot-2572 (review91) ghi trong docs/a11y-responsive-matrix.md —
 * WardBedClient loading/error, PermissionTreeClient error/notice/
 * loading, UserSelectorTree error/loading/checkbox 24px,
 * PermissionTree khung cuộn region + checkbox, CombinationClient
 * "Đang tải" trong td, UserSelectorDialog khung cuộn region.
 *
 * Planning/Review (senior tự approve, mẫu dot-2572): WCAG 2.2 AA
 * 4.1.3 Status Messages (lỗi động role="alert", tải/thành công
 * role="status", live region không đổi focus như NHS/GOV.UK),
 * 2.5.8 target ≥24px, 2.1.1 khung cuộn dọc focus được (region có
 * tên theo nội dung/heading sẵn có). "Đang tải" trong <td> bọc
 * <span role="status"> để không ghi đè vai trò ô bảng.
 * Không đổi nhãn nhìn thấy/nghiệp vụ/flow.
 *
 * Ngoại lệ có lý do: panel tóm tắt bệnh nhân WardBedClient
 * (border-teal-200 bg-teal-50, data-testid="patient-summary") là
 * panel nội dung có heading "Tóm tắt đợt nằm viện", không phải
 * thông báo thành công — không gắn role="status" (live region cả
 * panel sẽ đọc tràn); sửa lại cách đếm "1 thành công" của dot-2572.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const FILES = [
  'src/components/WardBedClient.tsx',
  'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx',
  'src/app/to-chuc/vai-tro/PermissionTree.tsx',
  'src/app/to-chuc/to-hop/CombinationClient.tsx',
  'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx',
];

const files = FILES.map((rel) => ({ rel, src: readFileSync(join(appRoot, rel), 'utf8') }));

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

function lineOf(src: string, index: number): number {
  return src.slice(0, index).split('\n').length;
}

function badWhere(pred: (tag: string) => boolean): string[] {
  const bad: string[] = [];
  for (const f of files) {
    for (const { tag, index } of openingTags(f.src)) {
      if (pred(tag)) bad.push(`${f.rel}:${lineOf(f.src, index)} ${tag.replace(/\s+/g, ' ').slice(0, 140)}`);
    }
  }
  return bad;
}

describe('dot2575 X-21 residual họ cây/giường/tổ hợp (review92 slice3)', () => {
  it('quét đủ 6 file với số lượng thật (guard chống quét rỗng)', () => {
    expect(files).toHaveLength(6);
    const count = (pred: (tag: string) => boolean) =>
      files.reduce((n, f) => n + openingTags(f.src).filter(({ tag }) => pred(tag)).length, 0);
    // hộp lỗi bg-red-50: WardBed 1 + PermissionTreeClient 2 +
    // UserSelectorTree 1 + Combination 1 + UserSelectorDialog 1
    expect(count((t) => /^<(p|div|span)\b/.test(t) && /(?:^|[\s"'])bg-red-50\b/.test(t))).toBe(6);
    // checkbox: UserSelectorTree 2 + PermissionTree 1 + Dialog 1
    expect(count((t) => t.startsWith('<input') && t.includes('type="checkbox"'))).toBe(4);
    // khung cuộn dọc: PermissionTree 1 + UserSelectorDialog 1
    expect(count((t) => t.includes('overflow-y-auto'))).toBe(2);
    // "Đang tải" hiển thị: WardBed 1 + PermissionTreeClient 2 +
    // UserSelectorTree 1 + Combination 1 + Dialog 1
    const loading = files.reduce((n, f) => n + f.src.split('Đang tải').length - 1, 0);
    expect(loading).toBe(6);
  });

  it('mọi hộp lỗi bg-red-50 có role="alert" (WCAG 4.1.3)', () => {
    expect(
      badWhere(
        (t) =>
          /^<(p|div|span)\b/.test(t) &&
          /(?:^|[\s"'])bg-red-50\b/.test(t) &&
          !t.includes('role="alert"'),
      ),
    ).toEqual([]);
  });

  it('hộp notice border-teal-200 bg-teal-50 có role="status"; panel tóm tắt giường không phải live region', () => {
    expect(
      badWhere(
        (t) =>
          /^<(p|div)\b/.test(t) &&
          t.includes('border-teal-200') &&
          /(?:^|[\s"'])bg-teal-50\b/.test(t) &&
          !t.includes('data-testid="patient-summary"') &&
          !t.includes('role="status"'),
      ),
    ).toEqual([]);
    const ward = files[0].src;
    const summary = openingTags(ward).find(({ tag }) => tag.includes('data-testid="patient-summary"'));
    expect(summary).toBeDefined();
    expect(summary?.tag).not.toContain('role=');
  });

  it('mọi "Đang tải" hiển thị nằm trong role="status" (td bọc span)', () => {
    const bad: string[] = [];
    for (const f of files) {
      const tags = openingTags(f.src);
      let from = 0;
      for (;;) {
        const idx = f.src.indexOf('Đang tải', from);
        if (idx === -1) break;
        from = idx + 1;
        const enclosing = [...tags].reverse().find((t) => t.index < idx && idx - t.index < 600);
        if (!enclosing || !enclosing.tag.includes('role="status"')) {
          bad.push(`${f.rel}:${lineOf(f.src, idx)} ${enclosing?.tag.replace(/\s+/g, ' ').slice(0, 140)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('mọi checkbox h-6 w-6 (24px, WCAG 2.5.8) hoặc h-11 w-11 (44px, dot-2923), không còn h-4 w-4', () => {
    expect(
      badWhere((t) => t.startsWith('<input') && t.includes('type="checkbox"') && !t.includes('h-6 w-6') && !t.includes('h-11 w-11')),
    ).toEqual([]);
    for (const f of files) expect(f.src, f.rel).not.toContain('h-4 w-4');
  });

  it('mọi khung overflow-y-auto là region focus được có tên (WCAG 2.1.1)', () => {
    expect(
      badWhere(
        (t) =>
          t.includes('overflow-y-auto') &&
          !(t.includes('tabIndex={0}') && t.includes('role="region"') && t.includes('aria-label')),
      ),
    ).toEqual([]);
  });
});
