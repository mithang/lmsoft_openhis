// dot-1899: BaseHosp residual keywordPlaceholder cac trang danh
// muc du-lieu-co-ban (stacked dot-1893 fc6b8b557, base V2.2
// 544f734ca; verify dot-1883 + dot-1893 chua co report luc mo
// round, khong fix-forward bat buoc). Goc HOSP.Web Views
// txt_keyword placeholder: SysMedicineUsage/Index Ma/Ten,
// SysDiagnosis/Index + Surgery Ten/Ma/Ma dau chu,
// SysTCMSyndrome/Index Ten/Ma/Ma dau chu, PharmacyWindow/Index
// Ten/Ma, SysNation/Index Ten/Ma/Ma dau chu,
// SysMedicineFormulation/Index Ten/Ma/Ma dau chu,
// SysMedicineUnit/Index Ten/Ma, PharmacyDepartment/Index
// Ten/Ma/Ma dau chu, MedicineSupplier/Index Ten/Ma/Ma dau chu,
// SysMedicineClassification/Index Ten/Ma/Ma dau chu,
// SysNationality/Index Ten/Ma/Ma dau chu, SysMedicine/Index
// Ten/Ma/Ma dau chu. FE truoc: 13 config/12 trang dung
// placeholder chung Tim theo ma / ten (keywordPlaceholder
// optional dot-1893 chua gan). Nay gan dung tung trang, chi
// placeholder, khong doi name/thu tu/endpoint/searchFields.
// Tab hc CommonLibrary khong them o phu (parity hc2 chua quyet),
// exact yp65/sfxm43 dot-2536 + Ma van=0 giu. Backend san khong sua .cs.
// Khong Shell/HO71/merge/push/deploy/DB/login/probe; gate org
// ScopeOrg + AuthToken/uploadYB/ReportUrl/role gate1480/
// SyncYbyp nguyen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);
const views = join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views');

// [trang FE, placeholder, so config, view goc]
const cases: [string, string, number, string][] = [
  ['cach-dung-thuoc', 'Mã/Tên', 1, 'SysMedicineUsage/Index.cshtml'],
  ['chan-doan', 'Tên/Mã/Mã đầu chữ', 2, 'SysDiagnosis/Index.cshtml'],
  ['chung-hau-dong-y', 'Tên/Mã/Mã đầu chữ', 1, 'SysTCMSyndrome/Index.cshtml'],
  ['cua-so-phat-thuoc', 'Tên/Mã', 1, 'PharmacyWindow/Index.cshtml'],
  ['dan-toc', 'Tên/Mã/Mã đầu chữ', 1, 'SysNation/Index.cshtml'],
  ['dang-bao-che', 'Tên/Mã/Mã đầu chữ', 1, 'SysMedicineFormulation/Index.cshtml'],
  ['don-vi-thuoc', 'Tên/Mã', 1, 'SysMedicineUnit/Index.cshtml'],
  ['khoa-duoc', 'Tên/Mã/Mã đầu chữ', 1, 'PharmacyDepartment/Index.cshtml'],
  ['nha-cung-cap-thuoc', 'Tên/Mã/Mã đầu chữ', 1, 'MedicineSupplier/Index.cshtml'],
  ['phan-loai-thuoc', 'Tên/Mã/Mã đầu chữ', 1, 'SysMedicineClassification/Index.cshtml'],
  ['quoc-tich', 'Tên/Mã/Mã đầu chữ', 1, 'SysNationality/Index.cshtml'],
  ['thuoc', 'Tên/Mã/Mã đầu chữ', 1, 'SysMedicine/Index.cshtml'],
];

describe('dot-1899 BaseHosp keywordPlaceholder danh muc du-lieu-co-ban', () => {
  it('goc txt_keyword placeholder dung tung view', () => {
    for (const [, ph, , view] of cases) {
      const origin = read(join(views, view));
      expect(origin).toContain('id="txt_keyword"');
      expect(origin).toContain(`placeholder="${ph}"`);
    }
    // config thu 2 cua chan-doan (phau thuat) cung placeholder
    const surgery = read(join(views, 'SysDiagnosis/Surgery.cshtml'));
    expect(surgery).toContain('id="txt_keyword"');
    expect(surgery).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
  });

  it('FE gan keywordPlaceholder dung goc, du so config, khong Ma van', () => {
    for (const [page, ph, count] of cases) {
      const src = read(join(appRoot, `src/app/du-lieu-co-ban/${page}/page.tsx`));
      const hits = [...src.matchAll(/keywordPlaceholder: '([^']+)'/g)].map((m) => m[1]);
      expect(hits).toEqual(Array(count).fill(ph));
      expect(src).not.toContain('Mã vần');
    }
  });

  it('exact yp65/sfxm43 dot-2536 giu nguyen, hc khong them o phu', () => {
    const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
    expect(names(page)).toHaveLength(65);
    expect(page).not.toContain('searchFields');
    expect(page).not.toContain('keywordPlaceholder');
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
    expect(commonLibraryTabConfigs.hc.searchFields?.map((f) => f.name)).toEqual(['zt']);
  });
});
