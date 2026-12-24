// dot-1566: BaseHosp residual chac chan — 5 select ma grid goc
// HOSP.Web co formatter nhan nhung cot bang Next.js con hien ma tho
// (xep chong dot-1557 7f3c4e20a). Goc:
// - yplx: SysMedicineUsage/Index (Views + Areas/PharmacyDrugStorage)
//   formatter 1 Thuoc Tay/2 Thuoc Dong y, form cung select.
// - crkbz: SysMedicineStorageIOMode/Index + ProductCrkfs/Index
//   formatter, EnumCrkbz In=0 Nhap kho/Out=1 Xuat kho (EnumDB.cs).
// - cwlx: SysWardBed/Index formatter 1 Nam/2 Nu/3 Hon hop,
//   EnumWardBedType male=1/female=2/Mix=3 (EnumDB.cs).
// - zxzqdw: SysMedicalOrderFrequency/Index formatter 1 ngay/2 gio/
//   3 Phut, form cung select.
// - zfxz: SysMedicine/Index + CommonLibrary/Index formatter theo
//   EnumZFXZv2 ZF=1 Tu tra/J=4 Loai A/Y=5 Loai B/B=6 Loai C
//   (EnumDB.cs); formatter goc con 0/2/3 ngoai options form nen
//   cac ma do fallback ma goc, khong tu them option vao form.
// Sua hep: mo allowlist knownSelectCellLabel them dung 5 field nay
// theo options tung field; select khac (yjbmjb/zbz/rel_lxcode/qxjb/
// Target/Gender) chua doi chieu grid formatter nen giu ma.
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell.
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
  read(join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web', rel));
const enumDb = () =>
  read(
    join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs',
    ),
  );

const YPLX = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Thuốc Tây' },
  { value: '2', label: 'Thuốc Đông y' },
];
const CRKBZ = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '0', label: 'Nhập kho' },
  { value: '1', label: 'Xuất kho' },
];
const CWLX = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Nam' },
  { value: '2', label: 'Nữ' },
  { value: '3', label: 'Hỗn hợp' },
];
const ZXZQDW = [
  { value: '1', label: 'ngày' },
  { value: '2', label: 'giờ' },
  { value: '3', label: 'Phút' },
];
const ZFXZ = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Tự trả' },
  { value: '4', label: 'Loại A' },
  { value: '5', label: 'Loại B' },
  { value: '6', label: 'Loại C' },
];

describe('dot-1566 grid formatter labels yplx/crkbz/cwlx/zxzqdw/zfxz BaseHosp', () => {
  it('goc: grid formatter + enum dung nhan 5 field', () => {
    const usage = hospWeb('Views/SysMedicineUsage/Index.cshtml');
    expect(usage).toContain('name: "yplx"');
    expect(usage).toContain('return "Thuốc Tây"');
    expect(usage).toContain('return "Thuốc Đông y"');
    const ioMode = hospWeb(
      'Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml',
    );
    expect(ioMode).toContain('name: "crkbz"');
    expect(ioMode).toContain('cellvalue == "0" ? "Nhập kho" : "Xuất kho"');
    const product = hospWeb('Areas/ProductManage/Views/ProductCrkfs/Index.cshtml');
    expect(product).toContain('cellvalue === "1" ? "Xuất kho" : "Nhập kho"');
    const bed = hospWeb('Views/SysWardBed/Index.cshtml');
    expect(bed).toContain('name: "cwlx"');
    expect(bed).toContain('return "Nam"');
    expect(bed).toContain('return "Hỗn hợp"');
    const freq = hospWeb('Views/SysMedicalOrderFrequency/Index.cshtml');
    expect(freq).toContain('name: "zxzqdw"');
    expect(freq).toContain('return "ngày"');
    expect(freq).toContain('return "Phút"');
    const med = hospWeb('Views/SysMedicine/Index.cshtml');
    expect(med).toContain('name: "zfxz"');
    expect(med).toContain('cellVallue == 1 ? "Tự trả"');
    expect(med).toContain('cellVallue == 4 ? "Loại A"');
    expect(med).toContain('cellVallue == 6 ? "Loại C"');
    const enums = enumDb();
    expect(enums).toContain('public enum EnumCrkbz');
    expect(enums).toContain('public enum EnumWardBedType');
    expect(enums).toContain('public enum EnumZFXZv2');
    expect(enums).toContain('ZF = 1');
    expect(enums).toContain('B = 6');
  });

  it('helper: 5 field map dung options, so/chuoi deu khop', () => {
    expect(knownSelectCellLabel('yplx', '1', YPLX)).toBe('Thuốc Tây');
    expect(knownSelectCellLabel('yplx', 2, YPLX)).toBe('Thuốc Đông y');
    expect(knownSelectCellLabel('crkbz', 0, CRKBZ)).toBe('Nhập kho');
    expect(knownSelectCellLabel('crkbz', '1', CRKBZ)).toBe('Xuất kho');
    expect(knownSelectCellLabel('cwlx', '1', CWLX)).toBe('Nam');
    expect(knownSelectCellLabel('cwlx', 2, CWLX)).toBe('Nữ');
    expect(knownSelectCellLabel('cwlx', '3', CWLX)).toBe('Hỗn hợp');
    expect(knownSelectCellLabel('zxzqdw', 1, ZXZQDW)).toBe('ngày');
    expect(knownSelectCellLabel('zxzqdw', '2', ZXZQDW)).toBe('giờ');
    expect(knownSelectCellLabel('zxzqdw', '3', ZXZQDW)).toBe('Phút');
    expect(knownSelectCellLabel('zfxz', '1', ZFXZ)).toBe('Tự trả');
    expect(knownSelectCellLabel('zfxz', 4, ZFXZ)).toBe('Loại A');
    expect(knownSelectCellLabel('zfxz', '5', ZFXZ)).toBe('Loại B');
    expect(knownSelectCellLabel('zfxz', 6, ZFXZ)).toBe('Loại C');
  });

  it('helper discriminating: select khac/rong/la/khong options -> undefined', () => {
    // dot-1579 supersede: yjbmjb/zbz/rel_lxcode/qxjb/Target/Gender nay
    // map theo options (test dot1579 khoa); select an cot ngoai
    // allowlist van giu ma.
    for (const name of ['ReportType', 'mbqx', 'zjlx']) {
      expect(knownSelectCellLabel(name, '1', [{ value: '1', label: 'X' }])).toBeUndefined();
    }
    // zfxz 0/2/3: formatter goc co nhan nhung ngoai options form
    // EnumZFXZv2 -> fallback ma goc, khong bia option.
    for (const v of ['0', '2', '3']) {
      expect(knownSelectCellLabel('zfxz', v, ZFXZ)).toBeUndefined();
    }
    expect(knownSelectCellLabel('yplx', '', YPLX)).toBeUndefined();
    expect(knownSelectCellLabel('crkbz', null, CRKBZ)).toBeUndefined();
    expect(knownSelectCellLabel('cwlx', '9', CWLX)).toBeUndefined();
    expect(knownSelectCellLabel('zxzqdw', '1', undefined)).toBeUndefined();
    // khong dua vao i18n toan cuc
    expect(formatCellValue('1', 'yplx')).toBe('1');
    expect(formatCellValue('1', 'zfxz')).toBe('1');
  });

  it('trang bang: field options dung goc, khong hideInTable', () => {
    expect(page('du-lieu-co-ban/cach-dung-thuoc')).toContain(
      "{ name: 'yplx', label: 'Loại thuốc', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc Tây' }, { value: '2', label: 'Thuốc Đông y' }] }",
    );
    expect(page('du-lieu-co-ban/phuong-thuc-nhap-xuat')).toContain(
      "{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }",
    );
    expect(page('san-pham/phuong-thuc-nhap-xuat')).toContain(
      "{ name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true, defaultValue: '0', options: [{ value: '0', label: 'Nhập kho' }, { value: '1', label: 'Xuất kho' }] }",
    );
    expect(page('thanh-toan/giuong-benh')).toContain(
      "{ name: 'cwlx', label: 'Loại giường bệnh', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Nam' }, { value: '2', label: 'Nữ' }, { value: '3', label: 'Hỗn hợp' }] }",
    );
    const zxzqdwField =
      "{ name: 'zxzqdw', label: 'Đơn vị thời gian chu kỳ', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'ngày' }, { value: '2', label: 'giờ' }, { value: '3', label: 'Phút' }] }";
    // dot-2422 review22: trang tan-suat nhan dung Index/Form goc
    // 'Đơn vị thời gian chu kỳ thực hiện'; tab CommonLibrary giu nhan cu.
    expect(page('thanh-toan/tan-suat-y-lenh')).toContain(
      zxzqdwField.replace(
        "label: 'Đơn vị thời gian chu kỳ'",
        "label: 'Đơn vị thời gian chu kỳ thực hiện'",
      ),
    );
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain(zxzqdwField);
    const zfxzField =
      "{ name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }";
    expect(page('du-lieu-co-ban/danh-muc-thuoc')).toContain(zfxzField);
    expect(page('du-lieu-co-ban/thuoc')).toContain(zfxzField);
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('knownSelectCellLabel(c.key, row[c.key], c.options)');
  });

  it('khong dung uploadYB/ReportUrl/detail ma: giu nguyen', () => {
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    expect(page('he-thong/bao-cao')).toContain('ReportClient'); // dot-2401: cay GetReportTree trong report.ts
    const medDetail = read(join(appRoot, 'src/components/MedicineDetail.tsx'));
    expect(medDetail).toContain("field('Tính chất tự trả (mã)', row.zfxz, 'medicine-detail-zfxz')");
  });
});
