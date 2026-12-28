// dot-1910: BaseHosp residual keywordPlaceholder tiep dot-1904
// (stacked 452f00dac, base V2.2 544f734ca; verify dot-1904
// PASS tinh xuat hien truoc commit, verify dot-1899 PASS tinh
// theo controller, khong fix-forward bat buoc). Goc HOSP.Web
// txt_keyword placeholder: RehabChargeClassification/Index:22
// + RehabChargeItem/Index:22 + RehabChargeItemComparison/
// Index:22 Ten/Ma/Ma dau chu (keyword qua getSearchPostData
// vao GetRehabChargeClassificationList/GetRehabChargeItemList/
// GetRehabChargeItemComparisonList), Organize/Index:29 +
// Department/Index:36 + Duty/Index:57 + Role/Index:29 +
// ItemsType/Index:53 Ten/Ma, Module/Index:29 Ten, Areas/
// ProductManage ProductUnit/Index:27 + ProductType/Index:27 +
// ProductCrkfs/Index:29 Ten (keyWord vao GetUnitGridJson/
// GetTypeGridJson/GetCrkfsGridJson), Areas/Sys SysGlobalConfig/
// Index:24 + Areas/AccessManage Registor/Index:28 Ten/Ma; moi
// view gui txt_keyword vao dung luoi cua listAction FE. FE
// truoc 14 trang dung placeholder chung Tim theo ma / ten. Nay
// gan dung tung trang, chi placeholder, khong doi name/thu tu/
// endpoint/searchFields. Loai tru ghi ly do: nguoi-dung/
// nhan-vien (theo chi dinh round, khong mo rong), to-hop (goc
// 4 view con placeholder khac nhau Ten thuoc/Ten vat tu/Ten
// hang muc/Ten, 1 config khong dai dien), bao-cao (quyet dinh
// parent ReportUrl/role gate1480), tu-van (goc gui txt_keyword
// thanh keyValue vao /Consult/GetDeptList, khong phai
// listAction GetConsultListByDept theo ksCode). Tab hc
// CommonLibrary khong them o phu, exact yp65/sfxm43 dot-2536 + Ma van=0
// giu, keywordPlaceholder dot-1899/1904 nguyen. Backend san
// khong sua .cs. Khong Shell/HO71/merge/push/deploy/DB/login/
// probe; gate org ScopeOrg + AuthToken/GetAccessKey nguyen.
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
const hospWeb = join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot');

// [trang FE, placeholder, view goc, action luoi goc, listAction FE]
const cases: [string, string, string, string, string][] = [
  ['phuc-hoi/phan-loai-phi', 'Tên/Mã/Mã đầu chữ', 'Views/RehabChargeClassification/Index.cshtml', '/RehabChargeClassification/GetRehabChargeClassificationList', 'RehabChargeClassification_GetRehabChargeClassificationList'],
  ['phuc-hoi/hang-muc-phi', 'Tên/Mã/Mã đầu chữ', 'Views/RehabChargeItem/Index.cshtml', '/RehabChargeItem/GetRehabChargeItemList', 'RehabChargeItem_GetRehabChargeItemList'],
  ['phuc-hoi/doi-chieu-hang-muc', 'Tên/Mã/Mã đầu chữ', 'Views/RehabChargeItemComparison/Index.cshtml', '/RehabChargeItemComparison/GetRehabChargeItemComparisonList', 'RehabChargeItemComparison_GetRehabChargeItemComparisonList'],
  ['to-chuc', 'Tên/Mã', 'Views/Organize/Index.cshtml', '/Organize/GetTreeGridJson', 'Organize_GetTreeGridJson'],
  ['to-chuc/khoa-phong', 'Tên/Mã', 'Views/Department/Index.cshtml', '/Department/GetTreeGridJson', 'Department_GetTreeGridJson'],
  ['to-chuc/chuc-vu', 'Tên/Mã', 'Views/Duty/Index.cshtml', '/Duty/GetGridJson', 'Duty_GetGridJson'],
  // dot-2414: vai-tro RoleClient rieng, placeholder Ten/Ma + Role_GetGridJson trong RoleClient.tsx.
  ['to-chuc/menu', 'Tên', 'Views/Module/Index.cshtml', '/Module/GetTreeGridJson', 'Module_GetTreeGridJson'],
  ['tu-dien/loai-tu-dien', 'Tên/Mã', 'Views/ItemsType/Index.cshtml', '/ItemsType/GetTreeGridJson', 'ItemsType_GetTreeGridJson'],
  ['san-pham/don-vi-san-pham', 'Tên', 'Areas/ProductManage/Views/ProductUnit/Index.cshtml', '/ProductManage/ProductUnit/GetUnitGridJson', 'ProductUnit_GetUnitGridJson'],
  ['san-pham/loai-san-pham', 'Tên', 'Areas/ProductManage/Views/ProductType/Index.cshtml', '/ProductManage/ProductType/GetTypeGridJson', 'ProductType_GetTypeGridJson'],
  ['san-pham/phuong-thuc-nhap-xuat', 'Tên', 'Areas/ProductManage/Views/ProductCrkfs/Index.cshtml', '/ProductManage/ProductCrkfs/GetCrkfsGridJson', 'ProductCrkfs_GetCrkfsGridJson'],
  ['he-thong/cau-hinh-toan-cuc', 'Tên/Mã', 'Areas/Sys/Views/SysGlobalConfig/Index.cshtml', '/Sys/SysGlobalConfig/GetGridJson', 'SysGlobalConfig_GetGridJson'],
  ['he-thong/dang-ky-truy-cap', 'Tên/Mã', 'Areas/AccessManage/Views/Registor/Index.cshtml', '/AccessManage/Registor/GetRegistorList', 'Registor_GetRegistorList'],
];

describe('dot-1910 BaseHosp keywordPlaceholder phuc-hoi/to-chuc/tu-dien/san-pham/he-thong', () => {
  it('goc txt_keyword placeholder + gui keyword dung luoi tung view', () => {
    for (const [, ph, view, action] of cases) {
      const origin = read(join(hospWeb, view));
      expect(origin).toContain('id="txt_keyword"');
      expect(origin).toContain(`placeholder="${ph}"`);
      expect(origin).toContain('$("#txt_keyword").val()');
      expect(origin).toContain(action);
    }
  });

  it('FE gan keywordPlaceholder dung goc tung trang, listAction nguyen, khong Ma van', () => {
    for (const [page, ph, , , listAction] of cases) {
      const src = read(join(appRoot, `src/app/${page}/page.tsx`));
      const hits = [...src.matchAll(/keywordPlaceholder: '([^']+)'/g)].map((m) => m[1]);
      expect(hits).toEqual([ph]);
      expect(src).toContain(`listAction: '${listAction}'`);
      expect(src).not.toContain('Mã vần');
    }
  });

  it('loai tru nguoi-dung/to-hop/bao-cao/tu-van khong gan placeholder; nhan-vien khoa goc Staff dot-2560', () => {
    for (const page of ['to-chuc/nguoi-dung', 'to-chuc/to-hop', 'he-thong/bao-cao', 'he-thong/tu-van']) {
      const src = read(join(appRoot, `src/app/${page}/page.tsx`));
      expect(src).not.toContain('keywordPlaceholder');
    }
    // dot-2564 review89 X-35: dot-2560 Staff gan placeholder dung
    // txt_keyword goc Staff/Index:34, khong con trong loai tru.
    expect(read(join(appRoot, 'src/app/to-chuc/nhan-vien/page.tsx'))).toContain(
      "keywordPlaceholder: 'Họ tên/Mã nhân viên/Điện thoại'",
    );
    // tu-van: goc gui txt_keyword thanh keyValue vao GetDeptList,
    // khong phai listAction GetConsultListByDept (theo ksCode)
    const consult = read(join(hospWeb, 'Views/Consult/Index.cshtml'));
    expect(consult).toContain('postData: { keyValue: $("#txt_keyword").val() }');
    expect(consult).toContain('/Consult/GetDeptList');
    // to-hop: 4 view con placeholder khac nhau
    const combination = ['Index', 'materialIndex', 'projectIndex', 'CatalogComparison']
      .map((v) => read(join(hospWeb, `Areas/Sys/Views/Combination/${v}.cshtml`)));
    expect(combination[0]).toContain('placeholder="Tên thuốc"');
    expect(combination[1]).toContain('placeholder="Tên vật tư"');
    expect(combination[2]).toContain('placeholder="Tên hạng mục"');
    expect(combination[3]).toContain('placeholder="Tên"');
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
