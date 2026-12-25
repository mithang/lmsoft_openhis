import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { liveOptionsFromRows } from '../../src/components/BaseCrudClient';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '../../src/lib/base-actions';

/**
 * dot-2388 (verify386-basehosp-catalog): "Danh sách khoa dược mở"
 * (PharmacyDepartment OpenMedicineIndex/OpenMadicineForm gốc HOSP.Web)
 * là Partial thật còn thiếu hẳn UI: 3 action
 * PharmacyDepartment_GetOpenMedicineGridJson/GetOpenMedicineFormJson/
 * OpenMedicineSubmitForm + PharmacyWindow_PharmacyDepartmentList đã có
 * trong allowlist BFF và schema typed (dot-2367) nhưng không trang nào
 * dùng, trong khi mô tả trang khoa-duoc ghi "+ thuốc được mở cho khoa".
 * Gốc: lưới Id(key ẩn)/yfbmmc/dlmc/zt(Hiệu lực)/CreatorCode/CreateTime/
 * LastModifierCode/LastModifyTime/px, tìm Tên/Mã/Mã đầu chữ, chỉ
 * Tạo mới + Sửa (không xóa); form bắt buộc yfbmCode (select
 * PharmacyWindow/PharmacyDepartmentList id=yfbmCode text=yfbmmc) +
 * dlCode (select ChargeCategory/GetTreeSelectJson), px, zt checkbox
 * Hiệu lực mặc định tích. Tổ chức lấy từ phiên như các trang Base khác
 * (BFF tự truyền OrganizeId, backend RequireMedicalOrg).
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/khoa-duoc/danh-sach-mo/page.tsx'),
  'utf8',
);
const parentPage = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/khoa-duoc/page.tsx'),
  'utf8',
);

describe('dot-2388 khoa dược mở (OpenMedicine) có UI thật đúng gốc', () => {
  it('trang con danh-sach-mo có CRUD đúng 3 action OpenMedicine, idField Id, không xóa; trang khoa-duoc liên kết tới', () => {
    expect(parentPage).toContain('href="/du-lieu-co-ban/khoa-duoc/danh-sach-mo"');
    expect(page).toContain("listAction: 'PharmacyDepartment_GetOpenMedicineGridJson'");
    expect(page).toContain("formAction: 'PharmacyDepartment_GetOpenMedicineFormJson'");
    expect(page).toContain("submitAction: 'PharmacyDepartment_OpenMedicineSubmitForm'");
    expect(page).toContain("idField: 'Id'");
    expect(page).toContain('Danh sách khoa dược mở');
    // Gốc chỉ Tạo mới/Sửa: không khai deleteAction cho CRUD này.
    const openCfg = page.slice(page.indexOf('Danh sách khoa dược mở'));
    expect(openCfg).not.toContain('deleteAction');
  });

  it('cột lưới đúng gốc: yfbmmc/dlmc hiện, mã chỉ ở form, audit chỉ ở cột', () => {
    const openCfg = page.slice(page.indexOf('Danh sách khoa dược mở'));
    expect(openCfg).toContain("{ name: 'yfbmmc', label: 'Tên khoa dược', hideInForm: true }");
    expect(openCfg).toContain("{ name: 'dlmc', label: 'Tên nhóm lớn', hideInForm: true }");
    expect(openCfg).toContain("name: 'yfbmCode'");
    expect(openCfg).toContain('hideInTable: true');
    expect(openCfg).toContain("{ name: 'zt', label: 'Hiệu lực' }");
    // dot-2495: px form hideInTable trước zt + px cột hideInForm cuối lưới.
    expect(openCfg).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true, placeholder: '' }"); // dot-2615
    expect(openCfg).toContain("{ name: 'px', label: 'Thứ tự', hideInForm: true }");
    for (const audit of ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']) {
      expect(openCfg, audit).toContain(`name: '${audit}'`);
    }
  });

  it('form select đúng nguồn gốc: khoa dược từ PharmacyDepartmentList, nhóm lớn từ ChargeCategory tree', () => {
    const openCfg = page.slice(page.indexOf('Danh sách khoa dược mở'));
    expect(openCfg).toContain("optionsAction: 'PharmacyWindow_PharmacyDepartmentList'");
    expect(openCfg).toContain("optionsValueField: 'yfbmCode'");
    expect(openCfg).toContain("optionsLabelField: 'yfbmmc'");
    expect(openCfg).toContain("optionsAction: 'ChargeCategory_GetTreeSelectJson'");
    // Cả hai mã bắt buộc như form gốc (required).
    expect(openCfg).toMatch(/name: 'yfbmCode'[^}]*required: true/);
    expect(openCfg).toMatch(/name: 'dlCode'[^}]*required: true/);
  });

  it('allowlist BFF giữ đúng kind: grid paged (mảng trần IList gốc), form row, submit ack, list khoa rows', () => {
    expect(BASE_READ_ACTIONS['PharmacyDepartment_GetOpenMedicineGridJson']).toBe('paged');
    expect(BASE_READ_ACTIONS['PharmacyDepartment_GetOpenMedicineFormJson']).toBe('row');
    expect(BASE_WRITE_ACTIONS['PharmacyDepartment_OpenMedicineSubmitForm']).toBe('ack');
    expect(BASE_READ_ACTIONS['PharmacyWindow_PharmacyDepartmentList']).toBe('rows');
  });

  it('options khoa dược map entity rows yfbmCode/yfbmmc, bỏ dòng thiếu mã/tên và trùng mã', () => {
    const rows = [
      { yfbmCode: 'YF01', yfbmmc: 'Khoa dược ngoại trú' },
      { yfbmCode: 'YF02', yfbmmc: 'Khoa dược Đông y' },
      { yfbmCode: 'YF01', yfbmmc: 'Trùng mã' },
      { yfbmCode: '', yfbmmc: 'Thiếu mã' },
      { yfbmCode: 'YF03', yfbmmc: null },
    ];
    expect(liveOptionsFromRows(rows, 'yfbmCode', 'yfbmmc')).toEqual([
      { value: 'YF01', label: 'Khoa dược ngoại trú' },
      { value: 'YF02', label: 'Khoa dược Đông y' },
    ]);
  });
});
