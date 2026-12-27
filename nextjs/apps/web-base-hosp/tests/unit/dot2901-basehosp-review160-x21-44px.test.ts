import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2901 (review160 slice2, X-21): residual 90 instance
 * min-h/min-w 32-43px/19 file sau dot-2896. Senior tự approve:
 * sửa họ dùng chung lớn nhất an toàn = họ vai trò
 * (RoleClient 25 + RoleUsersPanel 3 + PermissionTree 1 = 29
 * instance min-h 36/40px -> 44px, GOV.UK/WCAG 2.5.5). An toàn
 * layout: mọi instance là nút inline-flex items-center trong
 * container flex flex-wrap, input w-full/w-56, hoặc hàng cây
 * flex không chiều cao cố định — chỉ tăng chiều cao tối thiểu
 * 4-8px, không đổi chiều rộng/cấu trúc. Không đụng Shell.tsx.
 * Residual còn 61 instance/16 file; X-21 giữ PARTIAL (chưa live
 * boundingBox, screen-reader BLOCKED như dot-2896).
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const role = read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const panel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');
const tree = read('src/app/to-chuc/vai-tro/PermissionTree.tsx');
const x21 = read('docs/x21-live-coverage.md');

const under44 = /min-[hw]-\[(?:3[0-9]|4[0-3])px\]/g;
const count44 = (src: string) => src.match(/min-h-\[44px\]/g)?.length ?? 0;

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot2901 X-21 vùng bấm 44px họ vai trò', () => {
  it.each([
    ['RoleClient', role, 25],
    ['RoleUsersPanel', panel, 3],
    ['PermissionTree', tree, 1],
  ])('%s không còn min-h/min-w dưới 44px, đủ %i instance 44px', (_n, src, n) => {
    expect(src.match(under44) ?? []).toEqual([]);
    expect(count44(src)).toBeGreaterThanOrEqual(n as number);
  });

  it('nút thao tác bảng + phân trang RoleClient đều 44px (trước 36px)', () => {
    expect(role).not.toContain('min-h-[36px]');
    expect(role).not.toContain('min-h-[40px]');
    expect(role.match(/min-h-\[44px\] items-center rounded-md border border-slate-300 px-3 py-1\.5/g)?.length).toBeGreaterThanOrEqual(5);
  });

  // dot-2912 (review161 slice3b) nâng tiếp 28 instance N-Z:
  // residual hiện hành 33/9 (toàn bộ A-M), khóa chi tiết ở
  // dot2912-basehosp-review161-x21-44px-b.test.ts.
  it('residual toàn portal giảm 90 -> 61 (dot-2901) -> 33 instance/9 file (dot-2912)', () => {
    let instances = 0;
    let files = 0;
    for (const file of tsxFiles(join(root, 'src'))) {
      const hits = readFileSync(file, 'utf8').match(under44)?.length ?? 0;
      if (hits > 0) files += 1;
      instances += hits;
    }
    expect(instances).toBe(33);
    expect(files).toBe(9);
  });

  it('registry docs ghi dot-2901 + residual 61/16, X-21 giữ PARTIAL', () => {
    expect(x21).toContain('dot-2901 (review160 slice2');
    expect(x21).toContain('61 instance/16 file');
    expect(x21).toContain('X-21 giữ PARTIAL');
  });
});
