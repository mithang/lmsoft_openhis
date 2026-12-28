// dot-1595: BaseHosp residual chac chan — cot ma cwdj/typelevel/
// CategoryCode/Ex1/Type con hien ma tho (xep chong dot-1587
// 68fe2a145; dot-1587 ghi ro 5 field nay chua doi chieu). Goc
// HOSP.Web doi chieu tung field, khong tu map khi chua chac:
// - cwdj: SysWardBed/Form select bat buoc Cấp giường bệnh nap tu
//   top.clients.dataItems.BedGrade (ClientsData: SysItems.Code ->
//   detail Code/Name, cung nguon tu dien ItemsData) -> dictCode
//   BedGrade; grid Index khong co cot cwdj. Khong hard-map noi
//   dung tu dien.
// - CategoryCode: Organize/Form select bat buoc bindSelect
//   ItemsData/GetSelectJson code OrganizeType; grid Organize/Index
//   cot Phân loại cơ sở formatter dataItems OrganizeType ->
//   dictCode OrganizeType (2 trang to-chuc + chon-co-so).
// - Type: SysChargeCategoryTypeRelation/Form select bat buoc
//   bindSelect code ChargeCateType, entity ghi ro Type lien ket
//   tu dien ChargeCateType; grid Index co cot Loại (ma) + Tên
//   loại formatter cung 10 ma (shortcut hien thi) -> dictCode
//   ChargeCateType la nguon chuan form+o, khong hard-map 10 ma
//   vao form (tu dien co the co muc ngoai formatter).
// - typelevel: AntibioticTypeQuerry formatter cot Cấp phân loại
//   1 Phân loại cấp 1/2 Phân loại cấp 2 (else 'error'), form
//   AntibioticTypeSettingForm label cung 2 nhan, submit bat buoc
//   typelevel -> select tinh 1/2 + knownSelectCellLabel; ma la
//   fallback ma goc thay vi 'error'.
// - Ex1: ProjectController.TreeViewdata nut cha (sjkmdm rong)
//   Ex1='p', nut con Ex1='c'; goc khong hien cot -> options
//   p Nút cha/c Nút con chi map nhan cot, hideInForm giu nguyen
//   (khong vao form/payload).
// dictCode loi/rong: o fallback ma goc, gia tri hien tai van hien
// option ma goc (dictSelectOptions dot-1383), khong bia nhan.
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell/HO71.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  dictOptionsFromRows,
  dictSelectOptions,
  knownSelectCellLabel,
} from '../../src/components/BaseCrudClient';
import { formatCellValue } from '../../../../packages/i18n/src/format';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));

const TYPELEVEL = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Phân loại cấp 1' },
  { value: '2', label: 'Phân loại cấp 2' },
];
const EX1 = [
  { value: 'p', label: 'Nút cha' },
  { value: 'c', label: 'Nút con' },
];

describe('dot-1595 code labels cwdj/typelevel/CategoryCode/Ex1/Type BaseHosp', () => {
  it('goc: dict BedGrade/OrganizeType/ChargeCateType + formatter typelevel + Ex1 p/c', () => {
    const bedForm = hospWeb('Views/SysWardBed/Form.cshtml');
    expect(bedForm).toContain('Cấp giường bệnh:');
    expect(bedForm).toContain('<select id="cwdj" class="form-control required">');
    expect(bedForm).toContain('top.clients.dataItems.BedGrade');
    expect(hospWeb('Views/SysWardBed/Index.cshtml')).not.toContain('name: "cwdj"');
    // dataItems = SysItems.Code -> detail Code/Name (cung tu dien ItemsData)
    const clients = hospWeb('Controllers/ClientsDataController.cs');
    expect(clients).toContain('dictionaryItem.Add(item.Code, dictionaryItemList);');
    expect(clients).toContain('dictionaryItemList.Add(itemList.Code, itemList.Name);');

    const orgForm = hospWeb('Views/Organize/Form.cshtml');
    expect(orgForm).toContain('<select id="CategoryCode" name="CategoryCode" class="form-control required">');
    expect(orgForm).toContain('param: { code: "OrganizeType" }');
    const orgIndex = hospWeb('Views/Organize/Index.cshtml');
    expect(orgIndex).toContain("label: 'Phân loại cơ sở', name: 'CategoryCode'");
    expect(orgIndex).toContain("top.clients.dataItems['OrganizeType']");

    const relForm = hospWeb('Views/SysChargeCategoryTypeRelation/Form.cshtml');
    expect(relForm).toContain('<select id="Type" name="Type" class="form-control required">');
    expect(relForm).toContain('param: { code: "ChargeCateType" }');
    const relIndex = hospWeb('Views/SysChargeCategoryTypeRelation/Index.cshtml');
    expect(relIndex).toContain("label: 'Tên loại', name: 'Type'");
    expect(relIndex).toContain('cellvalue == "OutpatientReg"');
    const entity = read(
      join(
        repoRoot,
        'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeCategoryTypeRelationEntity.cs',
      ),
    );
    expect(entity).toContain('Liên kết từ điển ChargeCateType');

    const antiQuery = hospWeb('Views/AntibioticType/AntibioticTypeQuerry.cshtml');
    expect(antiQuery).toContain("label: 'Cấp phân loại', name: 'typelevel'");
    expect(antiQuery).toContain('return "Phân loại cấp 1";');
    expect(antiQuery).toContain('return "Phân loại cấp 2";');
    const antiForm = hospWeb('Views/AntibioticType/AntibioticTypeSettingForm.cshtml');
    expect(antiForm).toContain('Cấp phân loại:');
    expect(antiForm).toContain('data.typelevel = tlevel;');

    const project = hospWeb('Controllers/Sys/ProjectController.cs');
    expect(project).toContain('treepat.Ex1 = "c";');
    expect(project).toContain('tree.Ex1 = "p";');
    expect(project).toContain('tree.parentId = null;');
  });

  it('helper: typelevel/Ex1 map dung options, so/chuoi deu khop', () => {
    expect(knownSelectCellLabel('typelevel', '1', TYPELEVEL)).toBe('Phân loại cấp 1');
    expect(knownSelectCellLabel('typelevel', 2, TYPELEVEL)).toBe('Phân loại cấp 2');
    expect(knownSelectCellLabel('Ex1', 'p', EX1)).toBe('Nút cha');
    expect(knownSelectCellLabel('Ex1', 'c', EX1)).toBe('Nút con');
  });

  it('helper discriminating: dict field/ma la/rong -> undefined, fallback ma goc', () => {
    // dict field map qua dictOptions, khong vao allowlist tinh
    for (const name of ['cwdj', 'CategoryCode', 'Type', 'zc', 'kflb']) {
      expect(knownSelectCellLabel(name, '1', [{ value: '1', label: 'X' }])).toBeUndefined();
    }
    // typelevel ma la: goc formatter 'error', Next fallback ma goc
    expect(knownSelectCellLabel('typelevel', '3', TYPELEVEL)).toBeUndefined();
    expect(knownSelectCellLabel('typelevel', '', TYPELEVEL)).toBeUndefined();
    expect(knownSelectCellLabel('Ex1', 'r', EX1)).toBeUndefined();
    expect(knownSelectCellLabel('Ex1', null, EX1)).toBeUndefined();
    expect(knownSelectCellLabel('typelevel', '1', undefined)).toBeUndefined();
    expect(formatCellValue('3', 'typelevel')).toBe('3');
    expect(formatCellValue('p', 'Ex1')).toBe('p');
  });

  it('dict: rows tu dien -> options, gia tri ngoai tu dien giu ma goc', () => {
    const opts = dictOptionsFromRows([
      { id: 'A', text: 'Mục A' },
      { id: 2, text: 'Mục 2' },
      { id: '', text: 'bỏ' },
      { id: 'B', text: '' },
      null,
    ]);
    expect(opts).toEqual([
      { value: 'A', label: 'Mục A' },
      { value: '2', label: 'Mục 2' },
    ]);
    // muc da ngung/khong tai duoc: option ma goc, khong che preload
    expect(dictSelectOptions(opts, 'OLD')).toContainEqual({ value: 'OLD', label: 'OLD' });
    expect(dictSelectOptions(undefined, '')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
    ]);
  });

  it('trang bang: field dict/select dung goc, khong hideInTable', () => {
    expect(page('thanh-toan/giuong-benh')).toContain(
      "{ name: 'cwdj', label: 'Cấp giường bệnh', type: 'select', required: true, hideInTable: true, dictCode: 'BedGrade' }",
    );
    const category =
      "{ name: 'CategoryCode', label: 'Phân loại cơ sở', type: 'select', required: true, dictCode: 'OrganizeType' }";
    expect(page('to-chuc')).toContain(category);
    // dot-2417: chon-co-so bo CRUD trung, CategoryCode chi o to-chuc.
    expect(page('chon-co-so')).not.toContain(category);
    expect(page('thanh-toan/quan-he-phan-loai-phi')).toContain(
      "{ name: 'Type', label: 'Loại', type: 'select', required: true, dictCode: 'ChargeCateType' }",
    );
    // dot-2415: typelevel la label theo panel master-detail nhu form goc,
    // khong con select tay cap phan loai.
    const antiClient = read(join(appRoot, 'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx'));
    expect(antiClient).toContain("form.level === '1' ? 'Phân loại cấp 1' : 'Phân loại cấp 2'");
    expect(antiClient).toContain('Cấp phân loại:');
    expect(page('to-chuc/du-an')).toContain(
      "{ name: 'Ex1', label: 'Loại nút', type: 'select', hideInForm: true, options: [{ value: 'p', label: 'Nút cha' }, { value: 'c', label: 'Nút con' }] }",
    );
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("bffGet('ItemsData_GetSelectJson', { code })");
    expect(client).toContain('knownSelectCellLabel(c.key, row[c.key], c.options)');
  });

  it('khong dung uploadYB/ReportUrl/role gate: giu nguyen', () => {
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    expect(page('he-thong/bao-cao')).toContain('ReportClient'); // dot-2401: cay GetReportTree trong report.ts
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain('dot-1480: Thêm/Sửa bản ghi thư viện chung');
    expect(tabs).toContain("fixedParams: { libraryScope: 'common' }");
  });
});
