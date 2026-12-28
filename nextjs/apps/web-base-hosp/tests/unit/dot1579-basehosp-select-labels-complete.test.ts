// dot-1579: BaseHosp residual chac chan — 6 select tinh hien cot
// con lai ma cot bang Next.js con hien ma tho (xep chong dot-1566
// 8363c5b69; dot-1566 ghi ro 6 field nay chua doi chieu). Goc
// HOSP.Web da doi chieu tung field:
// - yjbmjb: PharmacyDepartment/Form select 1 Khoa duoc cap 1/2
//   Khoa duoc cap 2; grid PharmacyDepartment/Index khong co cot
//   nay (nhan form la nguon chac chan, nhu ybbz/ssdj dot-1557).
// - zbz: SysMedicalOrderFrequency/Form select 1 Co/0 Khong; grid
//   Index + CommonLibrary/Index co cot zbz nhung khong formatter
//   nen goc hien ma tho, nhan form la nguon chac chan.
// - rel_lxcode: SysMedicineAuthority/Form select 1 Thuoc dac
//   biet/2 Nhom thu phi lon/3 Khang sinh; grid Index hien cot
//   ten rel_lxname thay ma.
// - qxjb: AntibioticType/AntibioticTypeSettingForm select
//   0 Thuoc dung khong han che/1 Thuoc dung han che/2 Thuoc su
//   dung dac biet, qxjbmc luu tu nhan da chon; grid
//   AntibioticTypeQuerry an qxjb, hien qxjbmc.
// - Target: Module/Index formatter + Module/Form select expand
//   Khong co trang/iframe Trang khung/open Trang bat len/blank
//   Cua so moi; formatter goc con subpage/toplocation ngoai
//   options form nen fallback ma goc, khong tu them option.
// - Gender: Staff/Index formatter true Nam/false Nu + Staff/Form
//   select true/false; truoc day boolean roi formatCellValue
//   thanh Co/Khong sai goc.
// Sua hep: mo allowlist knownSelectCellLabel them dung 6 field
// nay theo options tung field, khep toan bo select tinh hien cot;
// select an cot (ReportType/mbqx/zjlx) va tu dien (zc/kflb) giu
// nguyen co che cu. Khong dung uploadYB/ReportUrl/role gate
// dot-1480/Shell/HO71.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownSelectCellLabel } from '../../src/components/BaseCrudClient';
import { formatCellValue } from '../../../../packages/i18n/src/format';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));

const YJBMJB = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Khoa dược cấp 1' },
  { value: '2', label: 'Khoa dược cấp 2' },
];
const ZBZ = [
  { value: '1', label: 'Có' },
  { value: '0', label: 'Không' },
];
const REL_LXCODE = [
  { value: '1', label: 'Thuốc đặc biệt' },
  { value: '2', label: 'Nhóm thu phí lớn' },
  { value: '3', label: 'Kháng sinh' },
];
const QXJB = [
  { value: '0', label: 'Thuốc dùng không hạn chế' },
  { value: '1', label: 'Thuốc dùng hạn chế' },
  { value: '2', label: 'Thuốc sử dụng đặc biệt' },
];
const TARGET = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: 'expand', label: 'Không có trang' },
  { value: 'iframe', label: 'Trang khung' },
  { value: 'open', label: 'Trang bật lên' },
  { value: 'blank', label: 'Cửa sổ mới' },
];
const GENDER = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: 'true', label: 'Nam' },
  { value: 'false', label: 'Nữ' },
];

describe('dot-1579 select labels yjbmjb/zbz/rel_lxcode/qxjb/Target/Gender BaseHosp', () => {
  it('goc: form select + grid formatter/an cot dung nhan 6 field', () => {
    const pharmacyForm = hospWeb('Views/PharmacyDepartment/Form.cshtml');
    expect(pharmacyForm).toContain('<select id="yjbmjb"');
    expect(pharmacyForm).toContain('<option value="1">Khoa dược cấp 1</option>');
    expect(pharmacyForm).toContain('<option value="2">Khoa dược cấp 2</option>');
    const pharmacyIndex = hospWeb('Views/PharmacyDepartment/Index.cshtml');
    expect(pharmacyIndex).not.toContain("name: 'yjbmjb'");
    expect(pharmacyIndex).not.toContain('name: "yjbmjb"');

    const freqForm = hospWeb('Views/SysMedicalOrderFrequency/Form.cshtml');
    expect(freqForm).toContain('<select class="form-control required" id="zbz">');
    expect(freqForm).toContain('<option value="1">Có</option>');
    expect(freqForm).toContain('<option value="0">Không</option>');
    const freqIndex = hospWeb('Views/SysMedicalOrderFrequency/Index.cshtml');
    expect(freqIndex).toContain('{ label: "Cờ tuần", name: "zbz", width: 100, align: "left" }');

    const authForm = hospWeb('Views/SysMedicineAuthority/Form.cshtml');
    expect(authForm).toContain('<select id="rel_lxcode"');
    expect(authForm).toContain('<option value="1">Thuốc đặc biệt</option>');
    expect(authForm).toContain('<option value="2">Nhóm thu phí lớn</option>');
    expect(authForm).toContain('<option value="3">Kháng sinh</option>');
    const authIndex = hospWeb('Views/SysMedicineAuthority/Index.cshtml');
    expect(authIndex).toContain('{ label: "Loại", name: "rel_lxname"');
    expect(authIndex).not.toContain('name: "rel_lxcode"');

    const antiForm = hospWeb('Views/AntibioticType/AntibioticTypeSettingForm.cshtml');
    expect(antiForm).toContain('<select id="qxjb"');
    expect(antiForm).toContain('<option value="0">Thuốc dùng không hạn chế</option>');
    expect(antiForm).toContain('<option value="1">Thuốc dùng hạn chế</option>');
    expect(antiForm).toContain('<option value="2">Thuốc sử dụng đặc biệt</option>');
    expect(antiForm).toContain('data.qxjbmc = $(\'#qxjb\').find("option:selected").text();');
    const antiQuery = hospWeb('Views/AntibioticType/AntibioticTypeQuerry.cshtml');
    expect(antiQuery).toContain("{ label: 'qxjb', name: 'qxjb', hidden: true");
    expect(antiQuery).toContain("{ label: 'Cấp quyền', name: 'qxjbmc'");

    const moduleIndex = hospWeb('Views/Module/Index.cshtml');
    expect(moduleIndex).toContain('label: \'Mục tiêu\', name: \'Target\'');
    expect(moduleIndex).toContain('return "Không có trang";');
    expect(moduleIndex).toContain('return "Trang khung";');
    expect(moduleIndex).toContain('return "Trang bật lên";');
    expect(moduleIndex).toContain('return "Cửa sổ mới";');
    // formatter goc con 2 ma ngoai options form
    expect(moduleIndex).toContain('cellvalue == "subpage"');
    expect(moduleIndex).toContain('cellvalue == "toplocation"');
    const moduleForm = hospWeb('Views/Module/Form.cshtml');
    expect(moduleForm).toContain('<option value="expand"');
    expect(moduleForm).toContain('<option value="blank"');
    expect(moduleForm).not.toContain('<option value="subpage"');

    const staffIndex = hospWeb('Views/Staff/Index.cshtml');
    expect(staffIndex).toContain("label: 'Giới tính', name: 'Gender'");
    expect(staffIndex).toContain("return 'Nam';");
    expect(staffIndex).toContain("return 'Nữ';");
    const staffForm = hospWeb('Views/Staff/Form.cshtml');
    expect(staffForm).toContain('<option value="true">Nam</option>');
    expect(staffForm).toContain('<option value="false">Nữ</option>');
  });

  it('helper: 6 field map dung options, so/chuoi/boolean deu khop', () => {
    expect(knownSelectCellLabel('yjbmjb', '1', YJBMJB)).toBe('Khoa dược cấp 1');
    expect(knownSelectCellLabel('yjbmjb', 2, YJBMJB)).toBe('Khoa dược cấp 2');
    expect(knownSelectCellLabel('zbz', 1, ZBZ)).toBe('Có');
    expect(knownSelectCellLabel('zbz', '0', ZBZ)).toBe('Không');
    expect(knownSelectCellLabel('rel_lxcode', '1', REL_LXCODE)).toBe('Thuốc đặc biệt');
    expect(knownSelectCellLabel('rel_lxcode', 2, REL_LXCODE)).toBe('Nhóm thu phí lớn');
    expect(knownSelectCellLabel('rel_lxcode', '3', REL_LXCODE)).toBe('Kháng sinh');
    expect(knownSelectCellLabel('qxjb', 0, QXJB)).toBe('Thuốc dùng không hạn chế');
    expect(knownSelectCellLabel('qxjb', '1', QXJB)).toBe('Thuốc dùng hạn chế');
    expect(knownSelectCellLabel('qxjb', 2, QXJB)).toBe('Thuốc sử dụng đặc biệt');
    expect(knownSelectCellLabel('Target', 'expand', TARGET)).toBe('Không có trang');
    expect(knownSelectCellLabel('Target', 'iframe', TARGET)).toBe('Trang khung');
    expect(knownSelectCellLabel('Target', 'open', TARGET)).toBe('Trang bật lên');
    expect(knownSelectCellLabel('Target', 'blank', TARGET)).toBe('Cửa sổ mới');
    // Gender backend bool: String(true/false) khop options form
    expect(knownSelectCellLabel('Gender', true, GENDER)).toBe('Nam');
    expect(knownSelectCellLabel('Gender', false, GENDER)).toBe('Nữ');
    expect(knownSelectCellLabel('Gender', 'true', GENDER)).toBe('Nam');
    expect(knownSelectCellLabel('Gender', 'false', GENDER)).toBe('Nữ');
  });

  it('helper discriminating: an cot/rong/la/khong options -> undefined', () => {
    for (const name of ['ReportType', 'mbqx', 'zjlx', 'zc', 'kflb']) {
      expect(knownSelectCellLabel(name, '1', [{ value: '1', label: 'X' }])).toBeUndefined();
    }
    // Target subpage/toplocation: formatter goc co nhan nhung ngoai
    // options form -> fallback ma goc, khong bia option.
    for (const v of ['subpage', 'toplocation']) {
      expect(knownSelectCellLabel('Target', v, TARGET)).toBeUndefined();
    }
    expect(knownSelectCellLabel('yjbmjb', '', YJBMJB)).toBeUndefined();
    expect(knownSelectCellLabel('zbz', null, ZBZ)).toBeUndefined();
    expect(knownSelectCellLabel('qxjb', '9', QXJB)).toBeUndefined();
    expect(knownSelectCellLabel('Gender', undefined, GENDER)).toBeUndefined();
    expect(knownSelectCellLabel('rel_lxcode', '1', undefined)).toBeUndefined();
    // khong dua vao i18n toan cuc; boolean formatCellValue van
    // Co/Khong chung, helper la lop tren dung nghia Gender.
    expect(formatCellValue('1', 'yjbmjb')).toBe('1');
    expect(formatCellValue(true, 'Gender')).toBe('Có');
  });

  it('trang bang: field options dung goc (dot-2421 supersede: yjbmjb hideInTable vi Index goc khong cot, chi Form)', () => {
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain(
      "{ name: 'yjbmjb', label: 'Cấp khoa dược', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Khoa dược cấp 1' }, { value: '2', label: 'Khoa dược cấp 2' }] }",
    );
    const zbzField =
      "{ name: 'zbz', label: 'Cờ tuần', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }";
    expect(page('thanh-toan/tan-suat-y-lenh')).toContain(zbzField);
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain(zbzField);
    expect(page('thanh-toan/uy-quyen-thuoc')).toContain(
      "{ name: 'rel_lxcode', label: 'Loại', type: 'select', required: true, hideInTable: true, defaultValue: '1', options: [{ value: '1', label: 'Thuốc đặc biệt' }, { value: '2', label: 'Nhóm thu phí lớn' }, { value: '3', label: 'Kháng sinh' }] }",
    );
    // dot-2415: qxjb options o lib/antibiotic-type (client master-detail)
    const antiLib = read(join(appRoot, 'src/lib/antibiotic-type.ts'));
    for (const opt of ["{ value: '0', label: 'Thuốc dùng không hạn chế' }", "{ value: '1', label: 'Thuốc dùng hạn chế' }", "{ value: '2', label: 'Thuốc sử dụng đặc biệt' }"]) {
      expect(antiLib).toContain(opt);
    }
    expect(page('to-chuc/menu')).toContain(
      "{ name: 'Target', label: 'Đích mở', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: 'expand', label: 'Không có trang' }, { value: 'iframe', label: 'Trang khung' }, { value: 'open', label: 'Trang bật lên' }, { value: 'blank', label: 'Cửa sổ mới' }] }",
    );
    expect(page('to-chuc/nhan-vien')).toContain(
      "{ name: 'Gender', label: 'Giới tính', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: 'true', label: 'Nam' }, { value: 'false', label: 'Nữ' }] }",
    );
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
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
