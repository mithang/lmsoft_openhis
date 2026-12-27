import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2912 (review161 slice3b, X-21): nửa N-Z của residual 61
 * instance min-h 32/36/40px/16 file sau dot-2901. Senior tự
 * approve (mẫu dot-2901, GOV.UK/WCAG 2.5.5): OrganizeLookup 6 +
 * PermissionTreeClient 3 + ProductUnitSelectClient 2 +
 * ProjectMxClient 3 + ReportClient 4 + UserSelectorTree 8 +
 * WardHeadSelectClient 2 = 28 instance -> min-h-[44px]. Bốn file
 * hằng class dùng chung (inputCls/btnCls/btnGhostCls/
 * btnDangerCls) nâng tại định nghĩa nên mọi chỗ dùng hưởng 44px.
 * An toàn layout: nút inline-flex/flex-wrap, input/select w-full/
 * w-56/max-w-md, nhãn/hàng cây flex không chiều cao cố định —
 * chỉ tăng chiều cao tối thiểu 4-12px, không đổi rộng/cấu trúc/
 * nghiệp vụ. Keyboard/aria cùng file: mọi thao tác đã là
 * button/input/select/label gốc (không div/span/li onClick);
 * bổ sung duy nhất UserSelectorTree — nhãn hàng cây người dùng
 * min-h-[44px] (trước hàng 32px, nhãn ~24px) + nút mở hộp
 * aria-haspopup="dialog" aria-expanded theo dialogOpen (APG
 * dialog). Checkbox h-6 w-6 (24px) giữ như dot-2901 ghi
 * residual ngoài mẫu số min-h, vùng bấm thật là nhãn 44px bọc
 * quanh. Không đụng A-M (slice2) + Shell.tsx. Residual toàn
 * portal 61/16 -> 33 instance/9 file (toàn bộ A-M); X-21 giữ
 * PARTIAL tới khi residual đóng + live boundingBox/keyboard/
 * aria-tree + screen-reader thật/parent quyết tiêu chí thay thế.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');

const NZ: Array<[string, string, number]> = [
  ['OrganizeLookup', 'src/app/to-chuc/OrganizeLookup.tsx', 6],
  ['PermissionTreeClient', 'src/app/to-chuc/phan-quyen/PermissionTreeClient.tsx', 3],
  ['ProductUnitSelectClient', 'src/app/san-pham/don-vi-san-pham/ProductUnitSelectClient.tsx', 2],
  ['ProjectMxClient', 'src/app/to-chuc/du-an/ProjectMxClient.tsx', 3],
  ['ReportClient', 'src/app/he-thong/bao-cao/ReportClient.tsx', 4],
  ['UserSelectorTree', 'src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx', 8],
  ['WardHeadSelectClient', 'src/app/thanh-toan/khu-phong/WardHeadSelectClient.tsx', 2],
];
const sources = NZ.map(([name, rel, n]) => [name, read(rel), n] as const);
const userTree = read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx');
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

describe('dot2912 X-21 vùng bấm 44px nửa N-Z', () => {
  it.each(sources.map(([name, src, n]) => [name, src, n] as const))(
    '%s sạch min-h/min-w dưới 44px, đủ instance 44px đã nâng',
    (_name, src, n) => {
      expect(src.match(under44) ?? []).toEqual([]);
      expect(count44(src)).toBeGreaterThanOrEqual(n);
    },
  );

  it('28 instance N-Z: tổng số nâng khớp từng file', () => {
    expect(NZ.reduce((sum, [, , n]) => sum + n, 0)).toBe(28);
    for (const [, src] of sources) {
      expect(src).not.toContain('min-h-[32px]');
      expect(src).not.toContain('min-h-[36px]');
      expect(src).not.toContain('min-h-[40px]');
    }
  });

  it('hằng class dùng chung Product/Project/Report/Ward đều 44px tại định nghĩa', () => {
    for (const [, src] of sources) {
      for (const cls of ['inputCls', 'btnCls', 'btnGhostCls', 'btnDangerCls']) {
        const def = src.match(new RegExp(`const ${cls} =\\s*'([^']+)'`))?.[1];
        if (def) expect(def, cls).toContain('min-h-[44px]');
      }
    }
  });

  it('keyboard: không div/span/li onClick trong 7 file N-Z (thao tác gốc button/input/select/label)', () => {
    for (const [name, src] of sources) {
      expect(src, name).not.toMatch(/<(div|span|li)[^>]*onClick/);
    }
  });

  it('UserSelectorTree: nhãn hàng cây 44px + nút mở hộp aria-haspopup/expanded', () => {
    expect(userTree).toContain(
      '<label className="flex min-h-[44px] items-center gap-2">',
    );
    expect(userTree).toContain('aria-haspopup="dialog"');
    expect(userTree).toContain('aria-expanded={dialogOpen}');
  });

  it('residual toàn portal 61/16 -> 33 instance/9 file, toàn bộ A-M của slice2', () => {
    const residual: Record<string, number> = {};
    for (const file of tsxFiles(join(root, 'src'))) {
      const hits = readFileSync(file, 'utf8').match(under44)?.length ?? 0;
      if (hits > 0) residual[basename(file)] = hits;
    }
    expect(residual).toEqual({
      'AgriSelectClient.tsx': 2,
      'AntibioticTypeClient.tsx': 3,
      'ApplicationOrganizeAuth.tsx': 6,
      'CombinationClient.tsx': 5,
      'CommonLibraryTabs.tsx': 2,
      'GzybCatalogueClient.tsx': 3,
      'ItemsDataByType.tsx': 3,
      'MedicineBhytClient.tsx': 2,
      'ModuleButtonClient.tsx': 7,
    });
    expect(Object.values(residual).reduce((a, b) => a + b, 0)).toBe(33);
  });

  it('registry docs ghi dot-2912 + residual 33/9, X-21 giữ PARTIAL', () => {
    expect(x21).toContain('dot-2912 (review161 slice3b');
    expect(x21).toContain('33 instance/9 file');
    expect(x21).toContain('X-21 giữ PARTIAL');
  });
});
