// dot-1587: BaseHosp residual chac chan — cot co/boolean hien cot
// con hien tho 1/0/true/false sau khi dot-1579 khep select tinh
// (xep chong dot-1579 b99ee0cb9). Goc HOSP.Web doi chieu tung field:
// - ynwbz/fybz: checkbox PharmacyDepartment/Form nhan tich Trong
//   vien / Cho phep phat thuoc, controller true->'1' con lai '0';
//   grid Index khong co 2 cot (nhu yjbmjb). Toan bo checkbox hien
//   cot (asLoginUser an cot + createOnly).
// - Locked: formatter User/Index cot Cho phep dang nhap —
//   Locked===true hoac zt!=='1' -> Vo hieu, con lai Binh thuong;
//   truoc day boolean roi formatCellValue Co/Khong duoi nhan Khoa.
// - checkstate: RoleAuthorize GetPermissionTree checkstate=
//   Count(quyen da gan) nen >0 Da gan, 0 Chua gan.
// isSynch/zt da co nhan formatCellValue (dot-1364), IsOpenToOrg
// bool da Co/Khong dung nghia — khong vao allowlist. Khong dung
// uploadYB/ReportUrl/role gate dot-1480/Shell/HO71.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownFlagCellLabel } from '../../src/components/BaseCrudClient';
import { formatCellValue } from '../../../../packages/i18n/src/format';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hospWeb = (rel: string) =>
  read(join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot', rel));

describe('dot-1587 flag labels ynwbz/fybz/Locked/checkstate BaseHosp', () => {
  it('goc: checkbox form + controller 1/0, formatter Locked, checkstate Count', () => {
    const form = hospWeb('Views/PharmacyDepartment/Form.cshtml');
    expect(form).toContain('<input id="ynwbz" name="ynwbz" type="checkbox" checked="checked"><label for="ynwbz">Trong viện</label>');
    expect(form).toContain('<input id="fybz" name="fybz" type="checkbox" checked="checked"><label for="fybz">Cho phép phát thuốc</label>');
    const index = hospWeb('Views/PharmacyDepartment/Index.cshtml');
    expect(index).not.toContain("name: 'ynwbz'");
    expect(index).not.toContain("name: 'fybz'");
    const controller = hospWeb('Controllers/PharmacyDrugStorage/PharmacyDepartmentController.cs');
    expect(controller).toContain('entity.ynwbz = entity.ynwbz == "true" ? "1" : "0";');
    expect(controller).toContain('entity.fybz = entity.fybz == "true" ? "1" : "0";');

    const userIndex = hospWeb('Views/User/Index.cshtml');
    expect(userIndex).toContain('label: "Cho phép đăng nhập", name: "Locked"');
    expect(userIndex).toContain('if (cellvalue === true || rowObject.zt !== "1")');
    expect(userIndex).toContain('>Vô hiệu</span>');
    expect(userIndex).toContain('>Bình thường</span>');

    const roleAuthorize = hospWeb('Controllers/Sys/RoleAuthorizeController.cs');
    expect(roleAuthorize).toContain('tree.checkstate = authorizedata.Count(t => t.ItemId == item.Id);');
  });

  it('helper: 4 field map dung nghia goc, chuoi/so/boolean deu khop', () => {
    expect(knownFlagCellLabel('ynwbz', '1')).toBe('Trong viện');
    expect(knownFlagCellLabel('ynwbz', 0)).toBe('Ngoài viện');
    expect(knownFlagCellLabel('ynwbz', true)).toBe('Trong viện');
    expect(knownFlagCellLabel('ynwbz', 'false')).toBe('Ngoài viện');
    expect(knownFlagCellLabel('fybz', '1')).toBe('Cho phép phát thuốc');
    expect(knownFlagCellLabel('fybz', 0)).toBe('Không cho phép phát thuốc');
    // Locked theo formatter goc: khoa hoac zt!=1 la Vo hieu
    expect(knownFlagCellLabel('Locked', true, { zt: '1' })).toBe('Vô hiệu');
    expect(knownFlagCellLabel('Locked', false, { zt: '0' })).toBe('Vô hiệu');
    expect(knownFlagCellLabel('Locked', null, { zt: '0' })).toBe('Vô hiệu');
    expect(knownFlagCellLabel('Locked', false, { zt: '1' })).toBe('Bình thường');
    expect(knownFlagCellLabel('Locked', null, { zt: '1' })).toBe('Bình thường');
    // checkstate la Count: trung lap >1 van Da gan
    expect(knownFlagCellLabel('checkstate', 1)).toBe('Đã gán');
    expect(knownFlagCellLabel('checkstate', 2)).toBe('Đã gán');
    expect(knownFlagCellLabel('checkstate', '0')).toBe('Chưa gán');
  });

  it('helper discriminating: field khac/rong/la -> undefined, fallback giu nguyen', () => {
    for (const name of ['zt', 'IsOpenToOrg', 'asLoginUser', 'uploadYB']) { // dot-1994: isSynch vao allowlist local
      expect(knownFlagCellLabel(name, '1', { zt: '1' })).toBeUndefined();
    }
    expect(knownFlagCellLabel('ynwbz', '')).toBeUndefined();
    expect(knownFlagCellLabel('ynwbz', '2')).toBeUndefined();
    expect(knownFlagCellLabel('fybz', null)).toBeUndefined();
    expect(knownFlagCellLabel('Locked', 'x', { zt: '1' })).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', '')).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', -1)).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', 'x')).toBeUndefined();
    // dot-1994: isSynch nhan local (formatCellValue tach is_synch
    // khong khop STATUS_LABELS issynch); boolean van qua formatCellValue
    expect(knownFlagCellLabel('isSynch', '1')).toBe('1 — Đã đồng bộ');
    expect(knownFlagCellLabel('isSynch', '3')).toBeUndefined();
    expect(formatCellValue(true, 'IsOpenToOrg')).toBe('Có');
    expect(formatCellValue('1', 'ynwbz')).toBe('1');
  });

  it('trang bang: field/nhan cot dung goc + wiring helper', () => {
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain(
      "{ name: 'ynwbz', label: 'Cờ trong/ngoài viện', type: 'checkbox', defaultValue: '1', hideInTable: true }" // dot-2421 supersede: Index goc khong cot ynwbz, chi Form,
    );
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain(
      "{ name: 'fybz', label: 'Cờ phát thuốc', type: 'checkbox', defaultValue: '1', hideInTable: true }" // dot-2421 supersede: Index goc khong cot fybz, chi Form,
    );
    expect(page('to-chuc/nguoi-dung')).toContain(
      "{ name: 'Locked', label: 'Cho phép đăng nhập', hideInForm: true }",
    );
    // dot-2414: phan-quyen cay quyen rieng, checkstate doc trong
    // lib/role-permission (quyen da gan) thay cot bang generic.
    expect(page('to-chuc/phan-quyen')).toContain('PermissionTreeClient');
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('knownFlagCellLabel(c.key, row[c.key], row)');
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
