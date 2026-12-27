import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2907 (review161 slice2, X-21): residual 61 instance
 * min-h/min-w 32-43px/16 file sau dot-2901. Senior tự approve
 * chia disjoint theo chữ cái đầu basename: slice2 nhận họ
 * file A-M (9 file/33 instance), slice3 nhận N-Z (7 file/28
 * instance: OrganizeLookup, PermissionTreeClient,
 * ProductUnitSelectClient, ProjectMxClient, ReportClient,
 * UserSelectorTree, WardHeadSelectClient) — không trùng file.
 * Mọi instance A-M là min-h 36/40px trên nút inline-flex
 * items-center, input/select w-full, label hàng chọn, tab
 * hoặc hàng cây w-full; nâng min-h lên 44px (WCAG 2.5.5)
 * chỉ tăng chiều cao tối thiểu 4-8px, không đổi bề rộng,
 * cấu trúc flex-wrap hay logic/aria/id. Không đụng Shell.tsx.
 * Residual sau slice2: 28 instance/7 file (toàn bộ N-Z của
 * slice3); X-21 giữ PARTIAL (chưa live boundingBox,
 * screen-reader BLOCKED như dot-2896).
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const x21 = read('docs/x21-live-coverage.md');

const under44 = /min-[hw]-\[(?:3[0-9]|4[0-3])px\]/g;
const count44 = (src: string) => src.match(/min-h-\[44px\]/g)?.length ?? 0;

// Họ file A-M của slice2: [đường dẫn, số instance 36/40px ở base]
const aToM: Array<[string, number]> = [
  ['src/app/thanh-toan/phan-loai-bao-hiem-nong-nghiep/AgriSelectClient.tsx', 2],
  ['src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx', 3],
  ['src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx', 6],
  ['src/app/to-chuc/to-hop/CombinationClient.tsx', 5],
  ['src/components/CommonLibraryTabs.tsx', 2],
  ['src/app/thanh-toan/co-so-bao-hiem-y-te/GzybCatalogueClient.tsx', 3],
  ['src/components/ItemsDataByType.tsx', 3],
  ['src/app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx', 2],
  ['src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx', 7],
];

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return name.endsWith('.tsx') ? [p] : [];
  });
}

describe('dot2907 X-21 vùng bấm 44px họ file A-M', () => {
  it.each(aToM)(
    '%s không còn min-h/min-w dưới 44px, đủ instance 44px',
    (rel, n) => {
      const src = read(rel);
      expect(basename(rel)[0]).toMatch(/[A-M]/);
      expect(src.match(under44) ?? []).toEqual([]);
      expect(count44(src)).toBe(n);
    },
  );

  it('tổng A-M đúng 33 instance, residual toàn portal còn 28/7 file N-Z', () => {
    expect(aToM.reduce((sum, [, n]) => sum + n, 0)).toBe(33);
    let instances = 0;
    const files: string[] = [];
    for (const file of tsxFiles(join(root, 'src'))) {
      const hits = readFileSync(file, 'utf8').match(under44)?.length ?? 0;
      if (hits > 0) files.push(basename(file));
      instances += hits;
    }
    expect(instances).toBe(28);
    expect(files.sort()).toEqual([
      'OrganizeLookup.tsx',
      'PermissionTreeClient.tsx',
      'ProductUnitSelectClient.tsx',
      'ProjectMxClient.tsx',
      'ReportClient.tsx',
      'UserSelectorTree.tsx',
      'WardHeadSelectClient.tsx',
    ]);
  });

  it('registry docs ghi dot-2907 A-M 33 + residual N-Z 28/7, X-21 giữ PARTIAL', () => {
    expect(x21).toContain('dot-2907 (review161 slice2');
    expect(x21).toContain('33 instance/9 file A-M');
    expect(x21).toContain('28 instance/7 file');
    expect(x21).toContain('X-21 giữ PARTIAL');
  });
});
