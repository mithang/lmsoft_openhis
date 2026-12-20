// dot-1520: BaseHosp quan-he-uy-quyen-thuoc luoi phai GetGridQx
// (residual dot-1501) doi chieu goc SysMedicineAuthorityRelation
// Index.cshtml: onSelectRow luoi nhan vien -> gridListQx(gh),
// postData {gh, organizeId, keyword txt_keyword_Qx}, colModel
// Id hidden + name (Ho ten) / qxCode (Ma quyen) / qxmc (Quyen),
// pager gridPagerQx, o tim placeholder "Ma quyen/Ten quyen".
// HOSP.API BaseController.Settlement.cs GetGridQx: Page(r,"gh asc")
// + GetGridQx(pagination, P(r,"gh"), Org(r), Keyword(r)), tra list
// phang (allowlist base-actions kind rows co san), Page mac dinh
// rows=15/cap 500 va khong tra total -> client gui tuong minh
// page/rows=20, trang sau chi mo khi trang day, khong bia tong so.
// DmnService GetGridQx: where b.gh=@gh and b.OrganizeId=@orgId,
// keyword loc qxCode/qxmc; VO name/qxCode/qxmc + b.* (id/qxId/gh
// noi bo khong hien). Read-only: chi bffGet, khong POST ghi;
// thieu gh khong goi (rong se bao "chua gan" gia). Giu nguyen
// Gan quyen dot-1501 (GetAuthorityList/UpdateAuthority), luu xong
// tai lai luoi Qx dang mo cung gh nhu reloadGrid goc.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AUTHORITY_GRID_PAGE_SIZE,
  authorityGridParams,
  authorityGridRowsFromRows,
} from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = readFileSync(
  join(appRoot, 'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx'),
  'utf8',
);
const client = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');
const actions = readFileSync(join(appRoot, 'src/lib/base-actions.ts'), 'utf8');

describe('dot-1520 BaseHosp GetGridQx read-only', () => {
  it('authorityGridParams: dung {gh, keyword, page, rows=20}, trim + clamp page', () => {
    expect(AUTHORITY_GRID_PAGE_SIZE).toBe(20);
    expect(authorityGridParams(' BS01 ', '  GN ', 2)).toEqual({
      gh: 'BS01',
      keyword: 'GN',
      page: '2',
      rows: '20',
    });
    // Keyword rong van gui tuong minh nhu postData goc; backend
    // IsNullOrWhiteSpace bo loc. Khong gui organizeId (BFF session).
    expect(authorityGridParams('BS01', '', 1)).toEqual({
      gh: 'BS01',
      keyword: '',
      page: '1',
      rows: '20',
    });
    expect(authorityGridParams('BS01', 'x', 0).page).toBe('1');
    expect(authorityGridParams('BS01', 'x', -3).page).toBe('1');
    expect(authorityGridParams('BS01', 'x', Number.NaN).page).toBe('1');
    expect(authorityGridParams('BS01', 'x', 2.9).page).toBe('2');
    expect(authorityGridParams('BS01', 'x', 1)).not.toHaveProperty('organizeId');
  });

  it('authorityGridRowsFromRows: dung 3 cot VO name/qxCode/qxmc, khong lo id/qxId', () => {
    const rows = authorityGridRowsFromRows([
      {
        id: 'rel-1',
        qxId: 'qx-guid-1',
        gh: 'BS01',
        name: 'Nguyễn Văn A',
        qxCode: 'GN',
        qxmc: 'Thuốc gây nghiện',
        zt: '1',
      },
      // Trung lap quan he trong DB: giu nguyen nhu jqGrid goc.
      { id: 'rel-2', qxId: 'qx-guid-1', name: 'Nguyễn Văn A', qxCode: 'GN', qxmc: 'Thuốc gây nghiện' },
      { name: null, qxCode: 'KS2', qxmc: null },
      'khong-phai-object',
      null,
      ['mang'],
    ]);
    expect(rows).toEqual([
      { name: 'Nguyễn Văn A', qxCode: 'GN', qxmc: 'Thuốc gây nghiện' },
      { name: 'Nguyễn Văn A', qxCode: 'GN', qxmc: 'Thuốc gây nghiện' },
      { name: '', qxCode: 'KS2', qxmc: '' },
    ]);
    expect(JSON.stringify(rows)).not.toContain('qx-guid-1');
    expect(authorityGridRowsFromRows(null)).toEqual([]);
    expect(authorityGridRowsFromRows({ rows: [] })).toEqual([]);
    expect(authorityGridRowsFromRows([])).toEqual([]);
  });

  it('client: wire bffGet GetGridQx read-only, cot/tim/phan trang dung goc', () => {
    expect(actions).toContain("'SysMedicineAuthorityRelation_GetGridQx': 'rows'");
    expect(client).toContain(
      "bffGet('SysMedicineAuthorityRelation_GetGridQx', params)",
    );
    expect(client).not.toContain(
      "bffPost('SysMedicineAuthorityRelation_GetGridQx'",
    );
    expect(client).toContain('Quyền đã gán');
    expect(client).toContain('placeholder="Mã quyền/Tên quyền"');
    expect(client).toContain('>Họ tên</th>');
    expect(client).toContain('>Mã quyền</th>');
    expect(client).toContain('>Quyền</th>');
    expect(client).toContain('{r.name || \'—\'}');
    expect(client).toContain('{r.qxCode || \'—\'}');
    expect(client).toContain('{r.qxmc || \'—\'}');
    // Trang sau chi khi trang day (API phang khong total, khong bia tong).
    expect(client).toContain(
      'disabled={qxLoading || qxRows.length < AUTHORITY_GRID_PAGE_SIZE}',
    );
    expect(client).toContain('quyền trên trang này');
    // Thieu gh khong goi API; loi/empty phan biet, khong bao chua gan gia.
    expect(client).toContain(
      'Vui lòng chọn nhân viên có mã nhân viên để xem quyền đã gán',
    );
    expect(client).toContain('Nhân viên này chưa được gán quyền ủy quyền thuốc.');
    expect(client).toContain('Không tải được quyền đã gán');
    // Race guard nhu panel Gan quyen.
    expect(client).toContain('qxReqRef');
  });

  it('giu nguyen Gan quyen dot-1501 + tai lai Qx sau luu, page bo residual', () => {
    expect(client).toContain(
      "bffGet('SysMedicineAuthorityRelation_GetAuthorityList', { gh })",
    );
    expect(client).toContain(
      "bffPost('SysMedicineAuthorityRelation_UpdateAuthority', {",
    );
    expect(client).toContain('AuthorityList: authorityListCsv(authGroups, authSelected)');
    expect(client).toContain('await loadAuthorityGrid(qxRow, qxPage, qxSearch)');
    expect(page).toContain('medicineAuthorityAssignment: true');
    expect(page).toContain('Quyền đã gán');
    expect(page).toContain('GetGridQx');
    expect(page).not.toContain('Chưa mở ở cổng mới');
    expect(page).not.toContain('promptField');
    expect(page).not.toContain('SysMedicineAuthorityRelation_SubmitForm');
  });
});
