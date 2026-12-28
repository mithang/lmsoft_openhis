// dot-1918: BaseHosp residual keywordPlaceholder/hideKeyword
// tiep dot-1910 (stacked 623f4630e, base V2.2 544f734ca;
// verify dot-1904 PASS tinh, verify dot-1910 PASS tinh xuat
// hien truoc commit, khong fix-forward bat buoc). Ra het config
// BaseCrudClient con placeholder chung ngoai loai tru parent
// (nguoi-dung/nhan-vien/to-hop/tu-van/quan-he-uy-quyen-thuoc/
// co-so-bao-hiem-y-te/bao-cao khong tu quyet):
// (a) 6 config gan keywordPlaceholder dung txt_keyword goc:
// Organize/Index:29 Ten/Ma (chon-co-so, cung listAction voi
// to-chuc dot-1910), SysChargeItem/Index:25 Ten/Ma/Ma dau chu
// (danh-muc-thu-phi + vat-tu), SysMedicine/Index:38 Ten/Ma/Ma
// dau chu (danh-muc-thuoc), Areas/PharmacyDrugStorage
// SysMedicineStorageIOMode/Index:28 Ten/Ma, ItemsData/Index:36
// Ten/Ma (ItemsDataByType, keyword+itemId); moi view gui
// txt_keyword vao dung luoi cua listAction FE.
// (b) 3 trang goc khong co o txt_keyword va action khong nhan
// keyword (AntibioticTypeQuerry + SelectGridList(typelevel,
// parentId), ModuleButton/Index + GetGridJson(moduleId),
// Areas/Sys Application/Index + GetGridJson(); HOSP.API
// BaseController tuong ung cung khong doc Keyword) nen o tim
// chung FE truoc day la o gia (gui params.keyword bi bo qua):
// gan hideKeyword: true dung comment BaseCrudClient "action
// goc khong nhan keyword". Chi placeholder/hideKeyword, khong
// doi name/thu tu/endpoint/searchFields/fixedParams. Tab hc
// CommonLibrary khong them o phu, exact yp65/sfxm43 dot-2536 + Ma van
// src=0 giu, keywordPlaceholder dot-1899/1904/1910 nguyen
// (tong 48). Backend san khong sua .cs. Khong Shell/HO71/
// merge/push/deploy/DB/login/probe; ReportUrl/role gate1480/
// hc parity/zxks ScopeOrg/AuthToken nguyen.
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
const hospApi = join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers');

// [file FE tuong doi src, placeholder, view goc, action luoi goc, listAction FE]
const cases: [string, string, string, string, string][] = [
  // dot-2417: chon-co-so bo CRUD Organize trung (khong con
  // keywordPlaceholder/listAction generic); khoa o dot2417.
  ['app/du-lieu-co-ban/danh-muc-thu-phi/page.tsx', 'Tên/Mã/Mã đầu chữ', 'Views/SysChargeItem/Index.cshtml', '/SysChargeItem/GetGridJson', 'SysChargeItem_GetGridJson'],
  ['app/du-lieu-co-ban/vat-tu/page.tsx', 'Tên/Mã/Mã đầu chữ', 'Views/SysChargeItem/Index.cshtml', '/SysChargeItem/GetGridJson', 'SysChargeItem_GetGridJson'],
  ['app/du-lieu-co-ban/danh-muc-thuoc/page.tsx', 'Tên/Mã/Mã đầu chữ', 'Views/SysMedicine/Index.cshtml', '/SysMedicine/GetGridJson', 'SysMedicine_GetGridJson'],
  ['app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx', 'Tên/Mã', 'Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml', '/PharmacyDrugStorage/SysMedicineStorageIOMode/GetGridJson', 'SysMedicineStorageIOMode_GetGridJson'],
  ['components/ItemsDataByType.tsx', 'Tên/Mã', 'Views/ItemsData/Index.cshtml', '/ItemsData/GetGridJson', 'ItemsData_GetGridJson'],
];

// [trang FE, view goc khong o tim, controller goc, chu ky action goc,
//  file HOSP.API, action API, listAction FE]
const hideCases: [string, string, string, string, string, string, string][] = [
  // dot-2415: loai-khang-sinh client master-detail rieng, khong con
  // hideKeyword/listAction generic; khoa o dot2415.
  // dot-2400: nut-chuc-nang client riêng gửi moduleId thật, không còn
  // hideKeyword/listAction generic; khóa ở dot2400.
  ['to-chuc/ung-dung', 'Areas/Sys/Views/Application/Index.cshtml', 'Areas/Sys/Controllers/ApplicationController.cs', 'GetGridJson()', 'BaseController.Sys.cs', 'Application_GetGridJson', 'Application_GetGridJson'],
];

describe('dot-1918 BaseHosp residual keywordPlaceholder con lai + hideKeyword o gia', () => {
  it('goc txt_keyword placeholder + gui keyword dung luoi tung view', () => {
    for (const [, ph, view, action] of cases) {
      const origin = read(join(hospWeb, view));
      expect(origin).toContain('id="txt_keyword"');
      expect(origin).toContain(`placeholder="${ph}"`);
      expect(origin).toContain('$("#txt_keyword").val()');
      expect(origin).toContain(action);
    }
  });

  it('FE gan keywordPlaceholder dung goc tung config, listAction nguyen, khong Ma van', () => {
    for (const [file, ph, , , listAction] of cases) {
      const src = read(join(appRoot, 'src', file));
      const hits = [...src.matchAll(/keywordPlaceholder: '([^']+)'/g)].map((m) => m[1]);
      expect(hits).toEqual([ph]);
      expect(src).toContain(`listAction: '${listAction}'`);
      expect(src).not.toContain('Mã vần');
      expect(src).not.toContain('hideKeyword');
    }
  });

  it('3 trang goc khong o txt_keyword, action goc + API khong doc keyword -> hideKeyword', () => {
    for (const [page, view, controller, signature, apiFile, apiAction, listAction] of hideCases) {
      const origin = read(join(hospWeb, view));
      expect(origin).not.toContain('id="txt_keyword"');
      expect(read(join(hospWeb, controller))).toContain(signature);
      const api = read(join(hospApi, apiFile));
      const start = api.indexOf(`[HttpPost("${apiAction}")]`);
      expect(start).toBeGreaterThanOrEqual(0);
      const segment = api.slice(start, api.indexOf('[HttpPost(', start + 1));
      expect(segment).not.toContain('Keyword(');
      const src = read(join(appRoot, `src/app/${page}/page.tsx`));
      expect([...src.matchAll(/hideKeyword: true/g)]).toHaveLength(1);
      expect(src).not.toContain('keywordPlaceholder');
      expect(src).toContain(`listAction: '${listAction}'`);
    }
    // BaseCrudClient: hideKeyword chan ca o nhap lan params.keyword
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('if (!config.hideKeyword && kw.trim()) params.keyword = kw.trim();');
    expect(client).toContain('{!config.hideKeyword ? (');
  });

  it('loai tru parent khong tu quyet placeholder/hideKeyword', () => {
    for (const page of [
      'to-chuc/to-hop',
      'he-thong/tu-van',
      'thanh-toan/co-so-bao-hiem-y-te',
      'he-thong/bao-cao',
    ]) {
      const src = read(join(appRoot, `src/app/${page}/page.tsx`));
      expect(src).not.toContain('keywordPlaceholder');
      expect(src).not.toContain('hideKeyword');
    }
    // dot-2564 review89 X-35: dot-2560 Staff gan placeholder dung
    // txt_keyword goc Staff/Index:34, khong con trong loai tru.
    // dot-2565 review89: nguoi-dung gan placeholder dung goc.
    expect(read(join(appRoot, 'src/app/to-chuc/nguoi-dung/page.tsx'))).toContain('keywordPlaceholder');
    expect(read(join(appRoot, 'src/app/to-chuc/nhan-vien/page.tsx'))).toContain(
      "keywordPlaceholder: 'Họ tên/Mã nhân viên/Điện thoại'",
    );
  });

  it('exact yp65/sfxm43 dot-2536 giu nguyen, hc khong them o phu, placeholder 1899/1904/1910 mau nguyen', () => {
    const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
    expect(names(page)).toHaveLength(65);
    expect(page).not.toContain('searchFields');
    expect(page).not.toContain('keywordPlaceholder');
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
    expect(commonLibraryTabConfigs.hc.searchFields?.map((f) => f.name)).toEqual(['zt']);
    // mau khoa cu: dot-1899 thuoc, dot-1904 hang-muc-phi, dot-1910 to-chuc
    expect(read(join(appRoot, 'src/app/du-lieu-co-ban/thuoc/page.tsx'))).toContain(
      "keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'",
    );
    expect(read(join(appRoot, 'src/app/thanh-toan/hang-muc-phi/page.tsx'))).toContain(
      "keywordPlaceholder: 'Tên/Mã/Mã đầu chữ'",
    );
    expect(read(join(appRoot, 'src/app/to-chuc/page.tsx'))).toContain("keywordPlaceholder: 'Tên/Mã'");
  });
});
