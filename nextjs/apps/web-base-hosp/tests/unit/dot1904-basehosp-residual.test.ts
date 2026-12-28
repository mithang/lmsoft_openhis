// dot-1904: BaseHosp residual keywordPlaceholder nhom thanh-toan
// (stacked dot-1899 e73d558f5, base V2.2 544f734ca; verify
// dot-1899 chua co report luc mo round, verify dot-1883/1893
// PASS, khong fix-forward bat buoc). Goc HOSP.Web Views
// txt_keyword placeholder: SysChargeClassification/Index:108
// Ten phan loai/Ma phan loai, SysWardBed/Index:21 Ma/Ten,
// SysChargeItem/Index:25 + Ward/Index:22 +
// SysAgriInsuranceChargeCategory/Index:22 +
// SysMedicalRecordChargeCategory/Index:22 Ten/Ma/Ma dau chu,
// ChargeCategory/Index:22 Ten, SysWardRoom/Index:22 So
// phong/Ma phong/Ma khu benh, SysChargeCategoryTypeRelation/
// Index:21 Ma loai/Ma nhom lon, SysMedicalOrderFrequency/
// Index:24 Ma/Ten, SysMedicineAuthority/Index:21 Ma quyen/Ten
// quyen; moi view gui keyword: $("#txt_keyword").val() vao
// dung GetGridJson/GetTreeGridJson cua listAction FE. FE truoc
// 11 trang dung placeholder chung Tim theo ma / ten. Nay gan
// dung tung trang, chi placeholder, khong doi name/thu tu/
// endpoint/searchFields. Loai tru: co-so-bao-hiem-y-te (goc
// Areas/Settlement GzybBaseInfo/MedicalInsuranceCatalogue
// khong txt_keyword), quan-he-uy-quyen-thuoc (goc 2 o
// txt_keyword_User/txt_keyword_Qx, quyet rieng). Tab hc
// CommonLibrary khong them o phu, exact yp65/sfxm43 dot-2536 + Ma van=0
// giu. Backend san khong sua .cs. Khong Shell/HO71/merge/push/
// deploy/DB/login/probe; gate org ScopeOrg + AuthToken/
// uploadYB/ReportUrl/role gate1480/SyncYbyp nguyen.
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

// [trang FE, placeholder, view goc, action luoi goc]
const cases: [string, string, string, string][] = [
  ['danh-muc-phan-loai-phi', 'Tên phân loại/Mã phân loại', 'SysChargeClassification/Index.cshtml', '/SysChargeClassification/GetTreeGridJson'],
  ['giuong-benh', 'Mã/Tên', 'SysWardBed/Index.cshtml', '/SysWardBed/GetGridJson'],
  ['hang-muc-phi', 'Tên/Mã/Mã đầu chữ', 'SysChargeItem/Index.cshtml', '/SysChargeItem/GetGridJson'],
  ['khu-phong', 'Tên/Mã/Mã đầu chữ', 'Ward/Index.cshtml', '/Ward/GetGridJson'],
  ['phan-loai-bao-hiem-nong-nghiep', 'Tên/Mã/Mã đầu chữ', 'SysAgriInsuranceChargeCategory/Index.cshtml', '/SysAgriInsuranceChargeCategory/GetGridJson'],
  ['phan-loai-phi-benh-an', 'Tên/Mã/Mã đầu chữ', 'SysMedicalRecordChargeCategory/Index.cshtml', '/SysMedicalRecordChargeCategory/GetGridJson'],
  ['phan-loai-phi', 'Tên', 'ChargeCategory/Index.cshtml', '/ChargeCategory/GetTreeGridJson'],
  ['phong-benh', 'Số phòng/Mã phòng/Mã khu bệnh', 'SysWardRoom/Index.cshtml', '/SysWardRoom/GetGridJson'],
  ['quan-he-phan-loai-phi', 'Mã loại/Mã nhóm lớn', 'SysChargeCategoryTypeRelation/Index.cshtml', '/SysChargeCategoryTypeRelation/GetGridJson'],
  ['tan-suat-y-lenh', 'Mã/Tên', 'SysMedicalOrderFrequency/Index.cshtml', '/SysMedicalOrderFrequency/GetGridJson'],
  ['uy-quyen-thuoc', 'Mã quyền/Tên quyền', 'SysMedicineAuthority/Index.cshtml', '/SysMedicineAuthority/GetGridJson'],
];

describe('dot-1904 BaseHosp keywordPlaceholder nhom thanh-toan', () => {
  it('goc txt_keyword placeholder + gui keyword dung luoi tung view', () => {
    for (const [, ph, view, action] of cases) {
      const origin = read(join(views, view));
      expect(origin).toContain('id="txt_keyword"');
      expect(origin).toContain(`placeholder="${ph}"`);
      expect(origin).toContain('$("#txt_keyword").val()');
      expect(origin).toContain(action);
    }
  });

  it('FE gan keywordPlaceholder dung goc tung trang, khong Ma van', () => {
    for (const [page, ph] of cases) {
      const src = read(join(appRoot, `src/app/thanh-toan/${page}/page.tsx`));
      const hits = [...src.matchAll(/keywordPlaceholder: '([^']+)'/g)].map((m) => m[1]);
      expect(hits).toEqual([ph]);
      expect(src).not.toContain('Mã vần');
    }
  });

  it('loai tru co-so-bhyt khong placeholder; quan-he-uy-quyen placeholder nhan vien', () => {
    const coSo = read(join(appRoot, 'src/app/thanh-toan/co-so-bao-hiem-y-te/page.tsx'));
    expect(coSo).not.toContain('keywordPlaceholder');
    // dot-2559: quan-he loc nhan vien co placeholder dung o loc goc.
    const quanHe = read(join(appRoot, 'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx'));
    expect(quanHe).toContain("keywordPlaceholder: 'Mã nhân viên/Họ tên/Khoa phòng'");
    const relation = read(join(views, 'SysMedicineAuthorityRelation/Index.cshtml'));
    expect(relation).toContain('id="txt_keyword_User"');
    expect(relation).toContain('id="txt_keyword_Qx"');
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
