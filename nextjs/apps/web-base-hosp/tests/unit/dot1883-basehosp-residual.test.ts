// dot-1883: BaseHosp residual CommonLibrary (xep chong dot-1880
// eda4efc7f, base V2.2 544f734ca; verify dot-1880 PASS, khong
// fix-forward bat buoc). Goc HOSP.Web CommonLibrary/Index:
// tab yp panel loc Thuoc Dong - Tay y select zxyfl ('' Tat ca
// selected/01 Thuoc Tay/03 Thuoc Dong y) + Trang thai hieu luc
// select zt ('' Tat ca/0 Vo hieu/1 Hieu luc) + Phan loai thuoc
// ypflMc/ypflCode floating, gridList1 postData keyword/ypgg/ycmc/
// organizeId="*"/zxyfl/zt/ypflCode/dlCode=''; tab hc select hczt
// Trang thai hieu luc '' Tat ca/0/1 nhung gridList3 doc nham
// $("#zt") tab yp (khong doc #hczt) - FE nay moi tab gui zt cua
// chinh no, khong sao chep loi cheo tab; tab sfxm toolbar select
// sfdl ('' ==Vui long chon==, bindSelect ChargeCategory/
// GetTreeSelectJson?organizeId=*, change reload gridList4
// postData keyword/organizeId="*"/sfdl/zt=''); tab sfdl/yzpc
// khong select zt (gridList2 zt='' cung, gridList5 keyword/orgId)
// nen khong them. API san: CommonLibrary_GetGridJson doc P zxyfl
// (->dlCode)/P zt/P ypflCode, SysChargeItem_GetGridJson doc
// P sfdl/P zt; BFF COMMON_LIBRARY_OPTIONS_ACTIONS cap orgScope
// "*" cho ChargeCategory_GetTreeSelectJson khi libraryScope.
// FE truoc: yp/hc khong searchFields (thieu han loc), sfxm sfdl
// o text Ma nhom. Nay yp 3 select khai ngoai fields trang
// (CommonLibraryTabs commonLibraryYpSearchFields, exact yp 65
// dem moi name: trong page giu nguyen), hc zt select, sfxm sfdl
// select FK nhan Nhom thu phi lon option tinh '' ==Vui long
// chon== dung dau + live options dot-1872. Kem sweep nhan
// py/staffPY Ma-van -> Ma dau chu toan web-base-hosp (goc Views
// khong co Ma-van; py luoi/form deu Ma dau chu), exact sfxm 36
// giu nguyen. Backend san khong sua .cs. Khong Shell/HO71/merge/
// push/deploy/DB/login/probe; gate org ScopeOrg + AuthToken/
// uploadYB/ReportUrl/role gate1480/SyncYbyp nguyen.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  commonLibraryTabConfigs,
  commonLibraryYpSearchFields,
} from '../../src/components/CommonLibraryTabs';
import { COMMON_LIBRARY_OPTIONS_ACTIONS, withBaseOrgScope } from '../../src/lib/base-bff';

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
const settlement = read(
  join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs'),
);
const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));

describe('dot-1883 BaseHosp CommonLibrary loc zxyfl/zt/ypflCode/sfdl + sweep Ma dau chu', () => {
  it('exact yp65/sfxm43 dot-2536 giu nguyen (searchFields ngoai fields)', () => {
    const strip = (src: string) =>
      src.split('\n').map((line) => line.split('//')[0]).join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(names(page));
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
    expect(commonLibraryTabConfigs.hc.fields.map((f) => f.name)).not.toContain('zxyfl');
  });

  it('goc yp/hc/sfxm: select zxyfl/zt/hczt/sfdl + postData; sfdl/yzpc khong zt select', () => {
    expect(origin).toContain('Thuốc Đông - Tây y:');
    expect(origin).toContain('<select id="zxyfl" name="zt"');
    expect(origin).toContain('<option value="01">Thuốc Tây</option>');
    expect(origin).toContain('<option value="03">Thuốc Đông y</option>');
    expect(origin).toContain('<select id="zt" name="zt" class="form-control">');
    expect(origin).toContain('<select id="hczt" name="zt" class="form-control">');
    expect(origin).toContain('zxyfl:$("#zxyfl").val(), zt: $("#zt").val()');
    expect(origin).toContain('<select id="sfdl" name="sfdl"');
    expect(origin).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId=*"');
    expect(origin).toContain('postData: { keyword: $("#txt_keyword_sfxm1").val(), organizeId: "*", sfdl: $("#sfdl").val(),zt:\'\' }');
    expect(origin).toContain("postData: { keyword: $(\"#txt_keyword_sfdl1\").val(), organizeId: \"*\",zt:'' }");
    expect(origin).toContain("return { keyword: keyword, orgId:'*' };");
  });

  it('API/BFF san: P zxyfl/zt/ypflCode + P sfdl + orgScope options "*"', () => {
    expect(sys2).toContain('var zxyfl = P(r, "zxyfl");');
    expect(sys2).toContain('if (!string.IsNullOrEmpty(zxyfl)) dlCode = zxyfl;');
    expect(sys2).toContain('P(r, "zt"), P(r, "ypflCode"), Keyword(r), P(r, "ypgg"), P(r, "ycmc"), dlCode');
    expect(settlement).toContain('P(r, "sfdl"), P(r, "zt"), Keyword(r)');
    expect(COMMON_LIBRARY_OPTIONS_ACTIONS.has('ChargeCategory_GetTreeSelectJson')).toBe(true);
    expect(
      withBaseOrgScope('ChargeCategory_GetTreeSelectJson', { libraryScope: 'common' }),
    ).toEqual({ orgScope: '*' });
  });

  it('FE yp 3 select dung thu tu/nhan/option, khong defaultValue (Tat ca nhu goc)', () => {
    // dot-1893 them ypgg/ycmc text sau 3 select dot-1883.
    expect(commonLibraryYpSearchFields.map((f) => f.name)).toEqual(['zxyfl', 'zt', 'ypflCode', 'ypgg', 'ycmc']);
    const [zxyfl, zt, ypfl] = commonLibraryYpSearchFields;
    expect(zxyfl).toMatchObject({ label: 'Thuốc Đông - Tây y', type: 'select' });
    expect(zxyfl.options).toEqual([
      { value: '', label: 'Tất cả' },
      { value: '01', label: 'Thuốc Tây' },
      { value: '03', label: 'Thuốc Đông y' },
    ]);
    expect(zt).toMatchObject({ label: 'Trạng thái hiệu lực', type: 'select' });
    expect(zt.options).toEqual([
      { value: '', label: 'Tất cả' },
      { value: '0', label: 'Vô hiệu' },
      { value: '1', label: 'Hiệu lực' },
    ]);
    expect(ypfl).toMatchObject({
      label: 'Phân loại thuốc',
      type: 'select',
      optionsAction: 'SysMedicineClassification_GetListSelectJson',
      optionsValueField: 'ypflCode',
      optionsLabelField: 'ypflmc',
      options: [{ value: '', label: 'Tất cả' }],
    });
    for (const f of commonLibraryYpSearchFields) expect(f.defaultValue).toBeUndefined();
    expect(tabs).toContain('searchFields: commonLibraryYpSearchFields'); // dot-1893 kem keywordPlaceholder trong spread
    expect(page).not.toContain('searchFields');
  });

  it('FE hc zt select Tat ca; sfdl/yzpc khong searchFields; sfxm sfdl select FK', () => {
    expect(commonLibraryTabConfigs.hc.searchFields).toEqual([
      {
        name: 'zt',
        label: 'Trạng thái hiệu lực',
        type: 'select',
        options: [
          { value: '', label: 'Tất cả' },
          { value: '0', label: 'Vô hiệu' },
          { value: '1', label: 'Hiệu lực' },
        ],
      },
    ]);
    expect(commonLibraryTabConfigs.sfdl.searchFields).toBeUndefined();
    expect(commonLibraryTabConfigs.yzpc.searchFields).toBeUndefined();
    expect(commonLibraryTabConfigs.sfxm.searchFields).toEqual([
      {
        name: 'sfdl',
        label: 'Nhóm thu phí lớn',
        type: 'select',
        optionsAction: 'ChargeCategory_GetTreeSelectJson',
        options: [{ value: '', label: '==Vui lòng chọn==' }],
      },
    ]);
    expect(tabs).not.toContain('Mã nhóm (sfdlCode)');
  });

  it('sweep Ma dau chu: src web-base-hosp khong con Ma-van, py CommonLibrary dung nhan goc', () => {
    let hits = 0;
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) hits += read(p).split('Mã vần').length - 1;
      }
    };
    walk(join(appRoot, 'src'));
    expect(hits).toBe(0);
    expect(page).toContain("{ name: 'py', label: 'Mã đầu chữ', required: true }");
    for (const key of ['sfdl', 'hc', 'sfxm'] as const) {
      expect(commonLibraryTabConfigs[key].fields.find((f) => f.name === 'py')?.label).toBe(
        'Mã đầu chữ',
      );
    }
    expect(origin).toContain("{ label: 'Mã đầu chữ', name: 'py'");
  });
});
