// dot-1601: BaseHosp residual chac chan — 5 field enum bat buoc
// goc HOSP.Web bi thieu han trong form Next (xep chong dot-1595
// 869cbaafd; quet DropDownList ToDescSelectList toan Views):
// - CollectionMethod: RehabChargeItem/Form select required
//   EnumCollectionMethod Service=1 So lan dich vu/Time=2 (ngam)
//   Thoi luong; grid Index cot Phuong thuc tinh phi formatter
//   1 So lan dich vu/0 Thoi luong. Next thieu ca cot+form ->
//   submit thieu field, backend int mac dinh 0. Nay select
//   required 1/2 + cot map nhan, ma 0 legacy theo formatter goc.
// - fjCode: ChargeCategory/Form (+SysCommonChargeCategoryForm)
//   select required EnumSffjdlCode 1001 Phi thuoc..1007 Phi gay
//   me; grid cot fjmc Phan loai so thuoc (backend suy fjmc tu
//   fjCode, form goc khong co o fjmc). Nay fjCode hideInTable +
//   fjmc hideInForm (tab sfdl truoc day fjmc vao form/payload).
// - jjcl: SysChargeItem/Form (+CommonLibrary ChargeItemForm)
//   select required EnumSfxmJjcl 1 Theo thoi luong/2 Theo so
//   luong (selected mac dinh Amount)/3 Theo dien tich; grid
//   khong cot -> hideInTable, defaultValue 2.
// - jzlx/jybz: SysMedicineAdd (+SysCommonMedicineAdd/
//   SysCommonStuffAdd) select required EnumBQJZQZ 1 Lam tron
//   theo ngay/2 Lam tron theo lan, EnumJybz 1 Thuoc co ban quoc
//   gia/2 bo sung Quy An/3 Khong co ban/4 Khong thuoc cac loai
//   tren; grid khong cot -> hideInTable.
// Khong lam: ypsxCode/kssCode (div dieu kien theo rel_lxcode +
// rel_value suy ra), sslx (entity Surgery rieng, chua co trang).
// Khong dung uploadYB/ReportUrl/role gate dot-1480/Shell/HO71
// (chi them field vao config tab, khong doi co che gate).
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

const CM = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '1', label: 'Số lần dịch vụ' },
  { value: '2', label: 'Thời lượng' },
];
const CM_FIELD =
  "{ name: 'CollectionMethod', label: 'Phương thức tính phí', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Số lần dịch vụ' }, { value: '2', label: 'Thời lượng' }] }";
const FJ_FIELD =
  "{ name: 'fjCode', label: 'Nhóm phân loại phí', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1001', label: 'Phí thuốc' }, { value: '1002', label: 'Phí khám' }, { value: '1003', label: 'Phí xét nghiệm' }, { value: '1004', label: 'Phí điều trị' }, { value: '1005', label: 'Phí giường bệnh' }, { value: '1006', label: 'Phí vật tư' }, { value: '1007', label: 'Phí gây mê' }] }";
const JJ_FIELD =
  "{ name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] }";
const JZ_FIELD =
  "{ name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }";
const JY_FIELD =
  "{ name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }";

describe('dot-1601 enum fields thieu CollectionMethod/fjCode/jjcl/jzlx/jybz BaseHosp', () => {
  it('goc: form DropDownList required + enum + formatter grid', () => {
    expect(hospWeb('Views/RehabChargeItem/Form.cshtml')).toContain(
      '@Html.DropDownList("CollectionMethod", Newtouch.Infrastructure.EnumCollectionMethod.Service.ToDescSelectList(), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    const rehabIndex = hospWeb('Views/RehabChargeItem/Index.cshtml');
    expect(rehabIndex).toContain('label: "Phương thức tính phí", name: "CollectionMethod"');
    expect(rehabIndex).toContain('return "Số lần dịch vụ";');
    expect(rehabIndex).toContain('return "Thời lượng";');

    expect(hospWeb('Views/ChargeCategory/Form.cshtml')).toContain(
      '@Html.DropDownList("fjCode", Newtouch.Infrastructure.EnumSffjdlCode.ypf.ToDescSelectList(), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(hospWeb('Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml')).toContain(
      'DropDownList("fjCode"',
    );
    // Nhãn gốc trong snapshot giữ nguyên; Next hiển thị nhãn sửa
    // "Nhóm phân loại phí" (slice S3) — lệch có chủ đích, xem
    // tests/unit/label-s3-nhom-phan-loai-phi.test.ts.
    expect(hospWeb('Views/ChargeCategory/Index.cshtml')).toContain(
      "{ label: 'Phân loại sở thuộc', name: 'fjmc'",
    );

    expect(hospWeb('Views/SysChargeItem/Form.cshtml')).toContain(
      '@Html.DropDownList("jjcl", Newtouch.Infrastructure.EnumSfxmJjcl.Amount.ToDescSelectList(((int)Newtouch.Infrastructure.EnumSfxmJjcl.Amount)), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(hospWeb('Views/CommonLibrary/ChargeItemForm.cshtml')).toContain('DropDownList("jjcl"');

    const medAdd = hospWeb('Views/SysMedicine/SysMedicineAdd.cshtml');
    expect(medAdd).toContain('DropDownList("jzlx", Newtouch.Infrastructure.EnumBQJZQZ.Day.ToDescSelectList()');
    expect(medAdd).toContain('DropDownList("jybz", Newtouch.Infrastructure.EnumJybz.Gjy.ToDescSelectList()');
    expect(hospWeb('Views/CommonLibrary/SysCommonMedicineAdd.cshtml')).toContain('DropDownList("jzlx"');
    expect(hospWeb('Views/CommonLibrary/SysCommonStuffAdd.cshtml')).toContain('DropDownList("jybz"');

    const enums = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs'),
    );
    expect(enums).toContain('[Description("Số lần dịch vụ")]');
    expect(enums).toContain('Service = 1,');
    expect(enums).toContain('ypf=1001,');
    expect(enums).toContain('[Description("Theo số lượng")]');
    expect(enums).toContain('Day = 1,');
    expect(enums).toContain('[Description("Thuốc cơ bản quốc gia")]');
  });

  it('helper: CollectionMethod 1/2 theo options, 0 legacy Thoi luong, ma la fallback', () => {
    expect(knownSelectCellLabel('CollectionMethod', '1', CM)).toBe('Số lần dịch vụ');
    expect(knownSelectCellLabel('CollectionMethod', 2, CM)).toBe('Thời lượng');
    expect(knownSelectCellLabel('CollectionMethod', '0', CM)).toBe('Thời lượng');
    expect(knownSelectCellLabel('CollectionMethod', 0, CM)).toBe('Thời lượng');
    expect(knownSelectCellLabel('CollectionMethod', '3', CM)).toBeUndefined();
    expect(knownSelectCellLabel('CollectionMethod', '', CM)).toBeUndefined();
    expect(knownSelectCellLabel('CollectionMethod', null, CM)).toBeUndefined();
    expect(formatCellValue('3', 'CollectionMethod')).toBe('3');
    // field hideInTable khong vao allowlist cot
    for (const name of ['fjCode', 'jjcl', 'jzlx', 'jybz']) {
      expect(knownSelectCellLabel(name, '1', [{ value: '1', label: 'X' }])).toBeUndefined();
    }
  });

  it('trang: field dung trang/entity, fjmc chi cot', () => {
    expect(page('phuc-hoi/hang-muc-phi')).toContain(CM_FIELD);
    const phanLoai = page('thanh-toan/phan-loai-phi');
    expect(phanLoai).toContain(FJ_FIELD);
    expect(phanLoai).toContain(
      "{ name: 'fjmc', label: 'Nhóm phân loại phí', hideInForm: true }",
    );
    for (const rel of [
      'du-lieu-co-ban/danh-muc-thu-phi',
      'du-lieu-co-ban/vat-tu',
      'thanh-toan/hang-muc-phi',
    ]) {
      expect(page(rel)).toContain(JJ_FIELD);
    }
    for (const rel of [
      'du-lieu-co-ban/thuoc',
      'du-lieu-co-ban/danh-muc-thuoc',
      'he-thong/thu-vien-chung',
    ]) {
      expect(page(rel)).toContain(JZ_FIELD);
      expect(page(rel)).toContain(JY_FIELD);
    }
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain(FJ_FIELD);
    expect(tabs).toContain(JJ_FIELD);
    expect(tabs).toContain(JZ_FIELD);
    expect(tabs).toContain(JY_FIELD);
    expect(tabs).toContain(
      "{ name: 'fjmc', label: 'Nhóm phân loại phí', hideInForm: true }",
    );
  });

  it('khong dung uploadYB/ReportUrl/role gate: giu nguyen', () => {
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }, promptField: { name: 'uploadYB'",
    );
    expect(page('he-thong/bao-cao')).toContain('cấu hình ReportUrl');
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain('dot-1480: Thêm/Sửa bản ghi thư viện chung');
    expect(tabs).toContain("fixedParams: { libraryScope: 'common' }");
    expect(tabs).toContain('libraryScope: true');
  });
});
