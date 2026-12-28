// dot-1893: BaseHosp residual CommonLibrary o keyword phu yp +
// placeholder keyword tung tab (stacked dot-1883 3e11f0dbf, base
// V2.2 544f734ca; verify dot-1883 chua co report luc mo round,
// khong fix-forward bat buoc). Goc HOSP.Web CommonLibrary/Index:
// tab yp txt_keyword_yp1 placeholder Ten/Ma/Ma dau chu/So chuan
// thuoc quoc gia, txt_keyword_yp2 placeholder Quy cach ->
// gridList1/reload postData ypgg, txt_keyword_yp3 placeholder
// Ten nha san xuat -> ycmc; sfdl txt_keyword_sfdl1 placeholder
// Ten; hc txt_keyword_hc1 Ten/Ma/Ma dau chu; sfxm
// txt_keyword_sfxm1 Ten/Ma/Ma dau chu; yzpc txt_keyword_yzpc
// Ma/Ten. API san CommonLibrary_GetGridJson doc P ypgg/P ycmc,
// BFF sanitize khong chan 2 param. FE truoc: yp thieu 2 o phu,
// moi tab dung placeholder chung Tim theo ma / ten. Nay yp them
// searchField text ypgg/ycmc ngoai fields trang (exact yp65 giu,
// sfxm36 giu), keywordPlaceholder optional trong BaseCrudConfig
// (khong khai = placeholder chung cu, trang khac nguyen) gan
// dung tung tab. Tab hc KHONG them o phu: txt_keyword_hc2
// placeholder Ten nha san xuat nhung gridList3 gui nham thanh
// ypgg, ycmc doc txt_keyword_yp3 tab yp, reload doc
// txt_keyword_hc3 khong ton tai - parity/sua y nhan chua ro,
// residual quyet rieng. Backend san khong sua .cs. Khong
// Shell/HO71/merge/push/deploy/DB/login/probe; gate org
// ScopeOrg + AuthToken/uploadYB/ReportUrl/role gate1480/
// SyncYbyp nguyen.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  commonLibraryTabConfigs,
  commonLibraryYpKeywordPlaceholder,
  commonLibraryYpSearchFields,
} from '../../src/components/CommonLibraryTabs';
import { sanitizeBasePayload } from '../../src/lib/base-actions';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);
const origin = read(
  join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/Index.cshtml'),
);
const sys2 = read(
  join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs'),
);
const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
const crud = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));

describe('dot-1893 BaseHosp CommonLibrary ypgg/ycmc yp + placeholder keyword tung tab', () => {
  it('exact yp65/sfxm43 dot-2536 giu nguyen (searchFields ngoai fields trang)', () => {
    expect(names(page)).toHaveLength(65);
    expect(page).not.toContain('searchFields');
    expect(page).not.toContain('keywordPlaceholder');
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
  });

  it('goc yp: 3 o keyword placeholder + postData ypgg/ycmc gridList1 va reload', () => {
    expect(origin).toContain('id="txt_keyword_yp1"');
    expect(origin).toContain('placeholder="Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia"');
    expect(origin).toContain('id="txt_keyword_yp2"');
    expect(origin).toContain('placeholder="Quy cách"');
    expect(origin).toContain('id="txt_keyword_yp3"');
    expect(origin).toContain('placeholder="Tên nhà sản xuất"');
    expect(origin).toContain(
      'ypgg: $("#txt_keyword_yp2").val() ,ycmc: $("#txt_keyword_yp3").val()',
    );
    expect(sys2).toContain('P(r, "ypgg"), P(r, "ycmc")');
    expect(sanitizeBasePayload({ ypgg: '500mg', ycmc: 'ABC', orgScope: '*' })).toEqual({
      ypgg: '500mg',
      ycmc: 'ABC',
    });
  });

  it('FE yp: ypgg/ycmc text sau 3 select dot-1883, nhan/placeholder goc, khong defaultValue', () => {
    expect(commonLibraryYpSearchFields.map((f) => f.name)).toEqual([
      'zxyfl',
      'zt',
      'ypflCode',
      'ypgg',
      'ycmc',
    ]);
    const [, , , ypgg, ycmc] = commonLibraryYpSearchFields;
    expect(ypgg).toEqual({ name: 'ypgg', label: 'Quy cách', placeholder: 'Quy cách' });
    expect(ycmc).toEqual({
      name: 'ycmc',
      label: 'Tên nhà sản xuất',
      placeholder: 'Tên nhà sản xuất',
    });
    for (const f of commonLibraryYpSearchFields) expect(f.defaultValue).toBeUndefined();
  });

  it('placeholder keyword tung tab dung txt_keyword_* goc, mac dinh chung giu nguyen', () => {
    expect(origin).toContain('id="txt_keyword_sfdl1"');
    expect(origin).toContain('placeholder="Tên"');
    expect(origin).toContain('id="txt_keyword_hc1"');
    expect(origin).toContain('id="txt_keyword_sfxm1"');
    expect(origin).toContain('placeholder="Tên/Mã/Mã đầu chữ"');
    expect(origin).toContain('id="txt_keyword_yzpc"');
    expect(origin).toContain('placeholder="Mã/Tên"');
    expect(commonLibraryYpKeywordPlaceholder).toBe(
      'Tên/Mã/Mã đầu chữ/Số chuẩn thuốc quốc gia',
    );
    expect(commonLibraryTabConfigs.sfdl.keywordPlaceholder).toBe('Tên');
    expect(commonLibraryTabConfigs.hc.keywordPlaceholder).toBe('Tên/Mã/Mã đầu chữ');
    expect(commonLibraryTabConfigs.sfxm.keywordPlaceholder).toBe('Tên/Mã/Mã đầu chữ');
    expect(commonLibraryTabConfigs.yzpc.keywordPlaceholder).toBe('Mã/Tên');
    expect(tabs).toContain('keywordPlaceholder: commonLibraryYpKeywordPlaceholder');
    expect(crud).toContain('keywordPlaceholder?: string;');
    expect(crud).toContain("placeholder={config.keywordPlaceholder ?? 'Tìm theo mã / tên'}");
  });

  it('hc khong sao chep loi gui nham: chi zt searchField, khong ypgg/ycmc', () => {
    // Goc: hc2 placeholder Ten nha san xuat nhung gui thanh ypgg;
    // ycmc doc o tab yp (gridList3) / o khong ton tai (reload).
    expect(origin).toContain('id="txt_keyword_hc2"');
    expect(origin).toContain(
      'ypgg: $("#txt_keyword_hc2").val() ,ycmc: $("#txt_keyword_yp3").val()',
    );
    expect(origin).toContain('ycmc: $("#txt_keyword_hc3").val()');
    expect(origin).not.toContain('id="txt_keyword_hc3"');
    expect(commonLibraryTabConfigs.hc.searchFields?.map((f) => f.name)).toEqual(['zt']);
    expect(commonLibraryTabConfigs.sfdl.searchFields).toBeUndefined();
    expect(commonLibraryTabConfigs.yzpc.searchFields).toBeUndefined();
  });
});
