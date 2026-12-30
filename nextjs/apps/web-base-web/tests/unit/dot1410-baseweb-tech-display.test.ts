// dot-1410 (W361): quet nhan tho/truong ky thuat hien thi con lai web-base-web
// (mau PDS dot-1394/EMR dot-1369). Chi hien thi: an GUID organizeId/id/
// topOrganizeId/authId tho, sua nhan 'ban goc' (quet sot) -> 'Ma ung dung'
// (appId la ma nghiep vu giu nguyen), Host/Account -> tieng Viet, zt/yplx
// catalog hien nhan Viet qua valueLabels, BaseCrud confirm/title khong GUID,
// ParentId label ro '(ma)' (giu cot/form lam nguon copy, nhu ItemId dot-1399).
// Payload/schema/BFF/logic khong doi.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { catalogCellText } from '@/lib/catalog-cell-text';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-1410 catalogCellText valueLabels', () => {
  const zt = { '1': 'Đang dùng', '0': 'Ngừng dùng' };
  it('zt/yplx ma da biet -> nhan Viet; ma la giu nguyen; rong -> —', () => {
    expect(catalogCellText('1', 'text', zt)).toBe('Đang dùng');
    expect(catalogCellText(0, 'text', zt)).toBe('Ngừng dùng');
    expect(catalogCellText('2', 'text', { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' })).toBe('Thuốc Đông y');
    expect(catalogCellText('9', 'text', zt)).toBe('9');
    expect(catalogCellText(null, 'text', zt)).toBe('—');
    // Khong valueLabels: hanh vi cu nguyen ven (dot-1382)
    expect(catalogCellText('1', 'text')).toBe('1');
    expect(catalogCellText([{ code: '1' }], 'keys')).toBe('1');
  });
});

describe('dot-1410 khong hien GUID/nhan tho', () => {
  it('khoa: bo cot organizeId; Users/UserDetail/Orgs khong render GUID to chuc', () => {
    const khoa = readApp('src/app/du-lieu-co-ban/khoa/page.tsx');
    expect(khoa).not.toContain("key: 'organizeId'");
    expect(khoa).toContain("{ key: 'code', header: 'Mã khoa', mono: true }");

    const users = readApp('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
    expect(users).not.toContain('shortOrgId');
    expect(users).not.toContain('title={r.organizeId');
    // Vòng 30 S2: chip tổ chức premium, trống vẫn '—' (dot-1427).
    expect(users).toContain('r.organizeName?.trim() ? (');
    expect(users).toContain("{r.organizeName.trim()}");
    expect(users).toContain('Tài khoản: {order');
    expect(users).not.toContain('Account: {order');
    // Logic giu nguyen: sort/filter van gui Account/departmentCode
    expect(users).toContain("sort: 'Account'");
    expect(users).toContain("params.set('departmentCode', dept)");

    const detail = readApp('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).not.toContain('text(row.organizeId)');
    expect(detail).not.toContain('text(row.topOrganizeId)');
    expect(detail).not.toContain('text(row.id)');
    expect(detail).toContain('label="Tên tổ chức"');
    expect(detail).toContain('label="Mã nhân viên" value={text(row.gh)}');

    const orgs = readApp('src/components/OrgsClient.tsx');
    expect(orgs).not.toContain('upstream không trả mã');
    expect(orgs).not.toContain('{r.organizeId}');
    expect(orgs).not.toContain('selected.organizeId ||');
    // Khoa dong/logic loc giu nguyen
    expect(orgs).toContain('getRowKey={(r: Org) => r.organizeId || r.name}');
  });

  it('SystemApps: het nhan ban goc/Host, an authId, giu appId ma nghiep vu', () => {
    const src = readApp('src/components/SystemAppsClient.tsx');
    expect(src).not.toContain("header: 'bản gốc'");
    expect(src).not.toContain('>bản gốc</dt>');
    expect(src).not.toContain('selected.authId');
    expect(src).not.toContain('>Host</dt>');
    expect(src).toContain("header: 'Mã ứng dụng'");
    expect(src).toContain('>Mã ứng dụng</dt>');
    expect(src).toContain('>Địa chỉ máy chủ</dt>');
    expect(src).toContain('{r.appId}');
    expect(src).toContain('{selected.appId}');
    expect(src).toContain('getRowKey={(r: RegApp) => r.appId || r.authId}');
  });

  it('catalog zt/yplx khai valueLabels; DutyDoctors het DutyCode tho', () => {
    const cachDung = readApp('src/app/du-lieu-co-ban/cach-dung-thuoc/page.tsx');
    expect(cachDung).toContain("valueLabels: { '1': 'Thuốc Tây', '2': 'Thuốc Đông y' }");
    expect(cachDung).toContain("valueLabels: { '1': 'Đang dùng', '0': 'Ngừng dùng' }");
    // Select form giu nguyen gia tri gui di
    expect(cachDung).toContain("{ value: '1', label: 'Thuốc Tây' }");
    const dang = readApp('src/app/du-lieu-co-ban/dang-bao-che/page.tsx');
    expect(dang).toContain("valueLabels: { '1': 'Đang dùng', '0': 'Ngừng dùng' }");
    const client = readApp('src/app/du-lieu-co-ban/CatalogClient.tsx');
    // dot-1454: caller truyền thêm field dữ liệu cho fallback formatCellValue
    expect(client).toContain(
      'catalogCellText(r[c.field ?? c.key], c.format, c.valueLabels, c.field ?? c.key)',
    );

    const duty = readApp('src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx');
    expect(duty).not.toContain('DutyCode).');
    expect(duty).toContain('không truyền mã chức vụ khi truy vấn');
  });

  it('BaseCrud: confirm/title khong GUID, cot suy an truong ky thuat, payload giu', () => {
    const src = readApp('src/components/BaseCrudClient.tsx');
    expect(src).not.toContain('Xóa bản ghi ${id}');
    expect(src).not.toContain('Sửa bản ghi ${editingId}');
    // dot-3417: xác nhận xóa qua OceanConfirmDialog (dot-3365), không window.confirm.
    expect(src).not.toContain('window.confirm');
    expect(src).toContain("message: 'Xóa bản ghi này? Thao tác này ghi thật vào hệ thống.',");
    expect(src).toContain("setPendingConfirm({ kind: 'delete', row });");
    expect(src).toContain("editingId ? 'Sửa bản ghi' : 'Thêm mới'");
    expect(src).toContain('creator|modifier');
    // Payload xoa/sua van gui id that
    expect(src).toContain('bffPost(config.deleteAction, { keyValue: id, entity: { [idField]: id } })');
    expect(src).toContain('if (editingId) entity[idField] = editingId;');
  });

  it('ParentId 5 field select cay dot-1485 (ItemsData bo dot-1450), ItemId select tu cay dot-1444; nhan cat gon sua', () => {
    const pages = [
      'src/app/co-so/page.tsx',
      'src/app/co-so/chi-tiet/page.tsx',
      'src/app/du-lieu-co-ban/khoa/page.tsx',
      'src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx',
      'src/app/du-lieu-co-ban/sys-items/page.tsx',
    ];
    for (const rel of pages) {
      const src = readApp(rel);
      // dot-1485: khong con nhap tay '(ma)', ParentId la select cay cap cha.
      expect(src, rel).toMatch(/\{ name: 'ParentId', label: '[^']+', type: 'select', (required: true, )?parentTree: \{ action: '[A-Za-z]+_Get(Child)?TreeSelectJson'/);
      expect(src, rel).not.toMatch(/ParentId', label: '[^']+ \(mã\)'/);
    }
    expect(readApp('src/app/tu-dien/page.tsx')).toContain(
      "{ name: 'ItemId', label: 'Loại từ điển', type: 'select', required: true }",
    );
    expect(readApp('src/app/danh-muc-thuoc/[ypCode]/page.tsx')).toContain(
      "{ label: 'Quy cách', value: fmtDetail(row.ypgg) }",
    );
    const phi = readApp('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(phi).toContain("{ label: 'Quy cách', value: fmtDetail(row.gg) }");
    expect(phi).toContain("{ label: 'Ghi chú', value: fmtDetail(row.bz) }");
    const home = readApp('src/app/page.tsx');
    expect(home).not.toContain("header: 'Điểm cuối API'");
    expect(home).toContain("header: 'Nguồn dữ liệu'");
  });
});
