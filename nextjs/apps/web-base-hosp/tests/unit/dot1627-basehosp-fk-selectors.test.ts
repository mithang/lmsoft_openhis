// dot-1627: BaseHosp residual FK catalog selectors + dict live +
// typelevel, chi sua chac chan doi chieu goc HOSP.Web/backend:
// - Co che optionsAction tong quat (dot-1617 residual): select FK nap
//   live tu action TreeSelect/ListSelect/BindSelect goc da co san
//   backend + allowlist BFF, Node {id,text} hoac entity rows
//   (badlCode dlCode/dlmc, parentId khang sinh Id/typeName), cot
//   hien text thay ma, loi tai fallback ma, gia tri cu ngoai danh
//   sach van hien option ma goc. bfCode phu thuoc bqCode nhu
//   SysWardBed/Form (doi khu nap lai phong + xoa chon cu).
// - FK text tho -> select dung action/param goc: ParentId co so/
//   khoa/menu/phan loai phi/danh muc phan loai, DepartmentCode
//   nhan vien, sfdlCode hang muc phi x3 + tab sfxm, dlCode thuoc
//   x2 + quan he loai phi + thu vien yp, mzprint*/reportdlcode,
//   bqCode/ksCode phong benh, bqCode/bfCode giuong benh, sfflCode
//   phuc hoi. Thu vien chung options organizeId="*" qua marker
//   libraryScope -> BFF orgScope (2 action options), backend
//   SysMedicalRecord..._GetListSelectJson ScopeOrg.
// - Field FK thieu han: badlCode/zxks/sqlx (SysChargeItem/Form,
//   grid khong cot -> hideInTable; tab sfxm chi badlCode/sqlx vi
//   zxks goc organizeId="*" khoa khong chac), zdlx dict
//   DiagnosisType (grid co cot), zbbz/yptssx/tsypbz dict thuoc
//   (tab hc khong zbbz: comment-out goc), hc dlCode disabled co
//   dinh 18 Phi vat tu nhu SysCommonStuffAdd.
// - typelevel: luoi goc cap 1 (fixedParams typelevel=1, truoc day
//   thieu param -> repo loc typelevel=null), parentId chon nhom
//   lon cap 1 thay GUID tho, qxjb an cot/qxjbmc cot-only/bo zt
//   (backend ep zt=1), backend suy qxjbmc tu qxjb + cap1
//   parentId=null/cap2 bat buoc cha.
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell/HO71;
// nbdlCode display:none goc + ksCode khoa duoc/tu van text goc +
// ParentId loai tu dien (form goc trong) giu nguyen.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { dictSelectOptions, liveOptionsFromRows } from '../../src/components/BaseCrudClient';
import { COMMON_LIBRARY_OPTIONS_ACTIONS, withBaseOrgScope } from '../../src/lib/base-bff';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));
const hospApi = (rel: string) =>
  read(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API', rel));
const tabs = () => read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));

function srcCount(needle: string): number {
  let n = 0;
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) n += read(p).split(needle).length - 1;
    }
  };
  walk(join(appRoot, 'src'));
  return n;
}

describe('dot-1627 FK selectors + dict live + typelevel BaseHosp', () => {
  it('helper liveOptionsFromRows: Node/entity/paged/trung/thieu', () => {
    expect(
      liveOptionsFromRows([
        { id: '01', text: 'Nhóm A' },
        { id: 2, text: 'Nhóm B' },
        { id: '01', text: 'Trùng mã' },
        { id: '', text: 'Rỗng' },
        { id: '03', text: '' },
        null,
        'x',
      ]),
    ).toEqual([
      { value: '01', label: 'Nhóm A' },
      { value: '2', label: 'Nhóm B' },
    ]);
    // entity ListSelect badlCode: dlCode/dlmc
    expect(
      liveOptionsFromRows([{ dlCode: 'BA1', dlmc: 'Bệnh án 1' }], 'dlCode', 'dlmc'),
    ).toEqual([{ value: 'BA1', label: 'Bệnh án 1' }]);
    // action paged AntibioticType_SelectGridList: {rows:[...]}
    expect(
      liveOptionsFromRows({ rows: [{ Id: 'g1', typeName: 'Nhóm lớn' }] }, 'Id', 'typeName'),
    ).toEqual([{ value: 'g1', label: 'Nhóm lớn' }]);
    expect(liveOptionsFromRows(null)).toEqual([]);
    expect(liveOptionsFromRows({})).toEqual([]);
    // gia tri cu ngoai danh sach van hien ma goc, khong bi che
    expect(dictSelectOptions([{ value: '01', label: 'Nhóm A' }], '99')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: '01', label: 'Nhóm A' },
      { value: '99', label: '99' },
    ]);
  });

  it('goc: bindSelect FK + dict + typelevel/parentId hidden', () => {
    expect(hospWeb('Views/Organize/Form.cshtml')).toContain(
      '$("#ParentId").bindSelect({\n            url: "/Organize/GetChildTreeSelectJson"',
    );
    expect(hospWeb('Views/Department/Form.cshtml')).toContain(
      'url: "/Department/GetTreeSelectJson?treeidFieldName=Id&organizeId="',
    );
    expect(hospWeb('Views/Module/Form.cshtml')).toContain('url: "/Module/GetTreeSelectJson"');
    expect(hospWeb('Views/Staff/Form.cshtml')).toContain(
      'url: "/Department/GetTreeSelectJson?organizeId="',
    );
    const charge = hospWeb('Views/SysChargeItem/Form.cshtml');
    expect(charge).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId="');
    expect(charge).toContain('url: "/SysMedicalRecordChargeCategory/GetListSelectJson?organizeId="');
    expect(charge).toContain('id: "dlCode",\n                text: "dlmc"');
    expect(charge).toContain('param: { code: "ExamTypeID" }');
    // nbdlCode display:none goc -> khong them
    expect(charge).toContain('<td class="formTitle" style="display:none">Nhóm thu phí lớn bảo hiểm nông nghiệp:</td>');
    const commonCharge = hospWeb('Views/CommonLibrary/ChargeItemForm.cshtml');
    expect(commonCharge).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId=*"');
    expect(commonCharge).toContain('url: "/SysMedicalRecordChargeCategory/GetListSelectJson?organizeId=*"');
    expect(hospWeb('Views/SysWardBed/Form.cshtml')).toContain(
      'url: "/SysWardRoom/GetWardRoomValidSelect?orgId=" + $(\'#OrganizeId\').val() + "&bqCode=" + $(\'#bqCode\').val()',
    );
    expect(hospWeb('Views/SysDiagnosis/Form.cshtml')).toContain(
      'param: { code: "DiagnosisType" }',
    );
    const med = hospWeb('Views/SysMedicine/SysMedicineAdd.cshtml');
    for (const code of ['MedicineTenderMethod', 'XT_YP_TSSX', 'tsypbz']) {
      expect(med).toContain(`param: { code: "${code}" }`);
    }
    // hc zbbz comment-out, dlCode disabled 18
    const stuff = hospWeb('Views/CommonLibrary/SysCommonStuffAdd.cshtml');
    expect(stuff).toContain('@* <td class="formTitle">Hình thức đấu thầu: </td>');
    expect(stuff).toContain('<select  disabled="disabled" id="dlCode"');
    expect(stuff).toContain('<option value="18">Phí vật tư</option>');
    // typelevel: luoi cap1 + chi tiet cap2, form label + parentId hidden
    const antiQuery = hospWeb('Views/AntibioticType/AntibioticTypeQuerry.cshtml');
    expect(antiQuery).toContain('url: "/AntibioticType/SelectGridList?typelevel=1"');
    expect(antiQuery).toContain('AntibioticTypeForm("", "2", parentId)');
    const antiForm = hospWeb('Views/AntibioticType/AntibioticTypeSettingForm.cshtml');
    expect(antiForm).toContain('<label id="typelevel" name="typelevel">Phân loại cấp 1</label>');
    expect(antiForm).toContain('<input type="hidden" id="parentId" />');
    expect(antiForm).toContain("data.qxjbmc = $('#qxjb').find(\"option:selected\").text();");
  });

  it('FE: exact optionsAction theo trang, khong con FK text tho trong nhom', () => {
    const CC = "optionsAction: 'ChargeCategory_GetTreeSelectJson'";
    const DEPT = "optionsAction: 'Department_GetTreeSelectJson'";
    // dot-2417: chon-co-so bo CRUD trung, ParentId Organize chi o to-chuc.
    expect(page('chon-co-so')).not.toContain('Organize_GetChildTreeSelectJson');
    for (const rel of ['to-chuc']) {
      expect(page(rel)).toContain(
        "{ name: 'ParentId', label: 'Cơ sở cha', type: 'select', required: true, optionsAction: 'Organize_GetChildTreeSelectJson' }",
      );
    }
    expect(page('to-chuc/khoa-phong')).toContain(
      `{ name: 'ParentId', label: 'Khoa cha', type: 'select', ${DEPT}, optionsParams: { treeidFieldName: 'Id' } }`,
    );
    expect(page('to-chuc/menu')).toContain("optionsAction: 'Module_GetTreeSelectJson'");
    expect(page('thanh-toan/danh-muc-phan-loai-phi')).toContain(
      "optionsAction: 'SysChargeClassification_GetTreeSelectJson', optionsParams: { treeidFieldName: 'Id' }",
    );
    const phanLoai = page('thanh-toan/phan-loai-phi');
    expect(phanLoai.split(CC).length - 1).toBe(4); // ParentId + mzprint x2 + reportdlcode
    expect(phanLoai).toContain("optionsParams: { treeidFieldName: 'dlId' }");
    expect(page('to-chuc/nhan-vien')).toContain(
      `{ name: 'DepartmentCode', label: 'Khoa', type: 'select', ${DEPT} }`,
    );
    for (const rel of [
      'du-lieu-co-ban/danh-muc-thu-phi',
      'du-lieu-co-ban/vat-tu',
      'thanh-toan/hang-muc-phi',
    ]) {
      const src = page(rel);
      expect(src).toContain(`{ name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', ${CC}, required: true }`);
      expect(src).toContain("name: 'badlCode'");
      expect(src).toContain("optionsValueField: 'dlCode', optionsLabelField: 'dlmc'");
      expect(src).toContain(`{ name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', ${DEPT}, hideInTable: true }`);
      expect(src).toContain("{ name: 'sqlx', label: 'Loại đăng ký', type: 'select', hideInTable: true, dictCode: 'ExamTypeID' }");
      expect(src).not.toContain("name: 'nbdlCode'");
    }
    for (const rel of ['du-lieu-co-ban/danh-muc-thuoc', 'du-lieu-co-ban/thuoc']) {
      const src = page(rel);
      expect(src).toContain(`{ name: 'dlCode', label: 'Nhóm lớn', type: 'select', ${CC}, required: true }`);
      for (const code of ['MedicineTenderMethod', 'XT_YP_TSSX', 'tsypbz']) {
        expect(src).toContain(`dictCode: '${code}'`);
      }
    }
    expect(page('thanh-toan/quan-he-phan-loai-phi')).toContain(CC);
    expect(page('thanh-toan/giuong-benh')).toContain(
      "optionsAction: 'SysWardRoom_GetWardRoomValidSelect', optionsDependsOn: 'bqCode'",
    );
    expect(page('thanh-toan/phong-benh')).toContain(
      `{ name: 'ksCode', label: 'Khoa', type: 'select', ${DEPT}, hideInTable: true }`,
    );
    expect(page('phuc-hoi/hang-muc-phi')).toContain(
      "optionsAction: 'RehabChargeItem_GetsfflBindSelect'",
    );
    expect(page('du-lieu-co-ban/chan-doan')).toContain(
      "{ name: 'zdlx', label: 'Loại chẩn đoán', type: 'select', dictCode: 'DiagnosisType' }",
    );
    // thu vien chung: sfdl ParentId + sfxm sfdl/badl/zxks/sqlx (zxks dot-1705), hc dlCode 18
    const t = tabs();
    expect(t.split(CC).length - 1).toBe(6); // dot-1883 +sfdl searchField select tab sfxm CommonLibrary; dot-2476 review60 +3 select bao cao tab sfdl
    expect(t).toContain("name: 'badlCode'");
    expect(t).toContain("dictCode: 'ExamTypeID'");
    expect(t.split("name: 'zxks'").length - 1).toBe(1); // dot-1705 tab sfxm
    expect(t).toContain("defaultValue: '18', options: [{ value: '18', label: 'Phí vật tư' }]");
    expect(t).not.toContain("dictCode: 'MedicineTenderMethod'"); // hc zbbz comment-out
    const common = page('he-thong/thu-vien-chung');
    expect(common).toContain(CC);
    for (const code of ['MedicineTenderMethod', 'XT_YP_TSSX', 'tsypbz']) {
      expect(common).toContain(`dictCode: '${code}'`);
    }
    // typelevel: dot-2415 master-detail client rieng (cap 1 + cap 2
    // theo parentId), khong con fixedParams/parent select generic.
    const anti = page('du-lieu-co-ban/loai-khang-sinh');
    expect(anti).toContain('AntibioticTypeClient');
    const antiClient = read(join(appRoot, 'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx'));
    expect(antiClient).toContain("typelevel: '1'");
    expect(antiClient).toContain("typelevel: '2'");
    expect(antiClient).toContain('parentId: parent.Id');
    expect(antiClient).not.toContain("{ name: 'zt'");
    // exact-set toan src: khong selector FK ngoai nhom da ra
    expect(srcCount("optionsAction: 'ChargeCategory_GetTreeSelectJson'")).toBe(20); // dot-2415: pin cu 16 stale tren base 2bf7c5fff (git grep HEAD dem 17, diff dot-2415 khong them ChargeCategory); dot-2476 review60 +3 select bao cao tab sfdl
    expect(srcCount("optionsAction: 'Department_GetTreeSelectJson'")).toBe(7); // dot-1705 +tab sfxm zxks
    expect(srcCount("optionsDependsOn: 'bqCode'")).toBe(1); // chi bfCode giuong benh
    expect(srcCount("name: 'nbdlCode'")).toBe(1); // dot-2476: chi validator common-library-submit, UI van an nhu goc display:none
    // giu nguyen text goc: khoa duoc/tu van ksCode, loai tu dien ParentId
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain("{ name: 'ksCode', label: 'Mã khoa tương ứng', required: true, hideInTable: true }");
    // dot-2415: pin cu 'Loại cha' stale tren base (trang da doi 'Cấp trên'
    // select o dot khac, diff dot-2415 khong cham tu-dien).
    expect(page('tu-dien/loai-tu-dien')).toContain("{ name: 'ParentId', label: 'Cấp trên', type: 'select', optionsAction: 'ItemsType_GetTreeSelectJson', hideInTable: true }");
  });

  it('BFF/backend: orgScope options thu vien + ScopeOrg badl + antibiotic derive', () => {
    expect([...COMMON_LIBRARY_OPTIONS_ACTIONS].sort()).toEqual([
      'ChargeCategory_GetTreeSelectJson',
      'SysMedicalRecordChargeCategory_GetListSelectJson',
    ]);
    for (const action of COMMON_LIBRARY_OPTIONS_ACTIONS) {
      expect(withBaseOrgScope(action, { libraryScope: 'common' })).toEqual({ orgScope: '*' });
      expect(withBaseOrgScope(action, {})).toEqual({});
      expect(withBaseOrgScope(action, { libraryScope: 'x' })).toEqual({});
    }
    // action khac khong duoc cap orgScope qua marker options
    expect(
      withBaseOrgScope('Department_GetTreeSelectJson', { libraryScope: 'common' }),
    ).toEqual({});
    const settlement = hospApi('Controllers/BaseController.Settlement.cs');
    expect(settlement).toContain(
      'Svc<ISysMedicalRecordChargeCategoryRepo>().GetValidList(ScopeOrg(r))',
    );
    const pharmacy = hospApi('Controllers/BaseController.Pharmacy.cs');
    expect(pharmacy).toContain('if (entity.typelevel != "1" && entity.typelevel != "2")');
    expect(pharmacy).toContain('entity.parentId = null;');
    expect(pharmacy).toContain('throw Fail("Vui lòng chọn nhóm lớn trước");');
    expect(pharmacy).toContain('entity.qxjbmc = entity.qxjb == "1" ? "Thuốc dùng hạn chế"');
    // client: marker thu vien + xoa field con khi doi cha + cot live label
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('liveOptions: !!(f.dictCode || f.optionsAction)');
    expect(client).toContain('if (dep.optionsDependsOn === f.name) next[dep.name] = \'\';');
    expect(client).toContain('libraryScopeKey ? { libraryScope: libraryScopeKey } : {}');
  });

  it('excluded giu nguyen: uploadYB/ReportUrl/role gate', () => {
    expect(page('to-chuc/khoa-phong')).toContain("promptField: { name: 'uploadYB'");
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    expect(srcCount('optionsAction')).toBeGreaterThan(0);
  });
});
