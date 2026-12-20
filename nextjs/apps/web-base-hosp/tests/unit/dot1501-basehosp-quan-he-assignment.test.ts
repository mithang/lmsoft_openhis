// dot-1501: BaseHosp quan-he-uy-quyen-thuoc assignment (residual
// dot-1449 gh/prompt) doi chieu goc SysMedicineAuthorityRelation
// Index.cshtml (luoi nhan vien GetGridJson + btn_edit "Gan quyen" theo
// gh dong chon) + Form.cshtml (treeview showcheck
// GetAuthorityList {gh,organizeId,keyword}, submitForm
// UpdateAuthority?gh= postData AuthorityList=String(getCheckedNodes()))
// + HOSP.API BaseController.Settlement.cs (GetAuthorityList Node nhom
// 1/2/3 parentId null + la qxId/qxmc/qxCode/rel_lxcode checkstate=so
// ban ghi dang gan; UpdateAuthority Require gh + PListOrClear
// AuthorityList, rong tuong minh = xoa het) + BFF allowlist
// base-actions (GetAuthorityList rows / UpdateAuthority ack co san).
// Bo prompt csv GUID raw dot-1449 + bo Them/Sua SubmitForm tren dong
// nhan vien (goc khong co). Payload nguyen {gh, AuthorityList csv}
// gom ca id nhom nhu getCheckedNodes DOM goc (checkbox_1/2 wdtree).
// Hien qxmc (qxCode), khong hien qxId GUID. Tim kiem loc client-side
// giu selection (goc reload cay theo keyword roi luu se xoa quyen
// ngoai ket qua loc — khong replicate loi mat du lieu).
// Residual dot-1501 (luoi phai GetGridQx chua mo) da dong o dot-1520:
// nut Quyen da gan read-only GetGridQx, khoa chi tiet o dot1520 test.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  authorityListCsv,
  authorityTreeFromRows,
} from '../../src/components/BaseCrudClient';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = readFileSync(
  join(appRoot, 'src/app/thanh-toan/quan-he-uy-quyen-thuoc/page.tsx'),
  'utf8',
);
const client = readFileSync(join(appRoot, 'src/components/BaseCrudClient.tsx'), 'utf8');
const actions = readFileSync(join(appRoot, 'src/lib/base-actions.ts'), 'utf8');

const rows = [
  { id: '1', text: 'Thuốc đặc biệt', value: 'tsypbz', parentId: null, checkstate: 0, hasChildren: true },
  { id: '2', text: 'Nhóm thu phí lớn', value: 'sfdlCode', parentId: null, checkstate: 0, hasChildren: true },
  { id: '3', text: 'Kháng sinh', value: 'kssCode', parentId: null, checkstate: 0, hasChildren: true },
  { id: 'qx-a', text: 'Thuốc gây nghiện', value: 'GN', parentId: '1', checkstate: 1 },
  { id: 'qx-b', text: 'Thuốc hướng thần', value: 'HT', parentId: '1', checkstate: 0 },
  { id: 'qx-c', text: 'Kháng sinh cấp 2', value: 'KS2', parentId: '3', checkstate: 2 },
  { id: 'qx-d', text: 'Quyền lạ', value: 'LA', parentId: '9', checkstate: 1 },
  { id: 'qx-a', text: 'Trùng', value: 'TR', parentId: '1', checkstate: 0 },
  { id: '', text: 'Rỗng', parentId: '1', checkstate: 1 },
  { id: 'qx-e', text: '', parentId: '1', checkstate: 1 },
];

describe('dot-1501 BaseHosp quan-he assignment', () => {
  it('authorityTreeFromRows: nhom 1/2/3 + la theo parentId, checkstate>0 dang gan', () => {
    const { groups, selected } = authorityTreeFromRows(rows);
    expect(groups.map((g) => [g.id, g.text, g.leaves.map((l) => l.id)])).toEqual([
      ['1', 'Thuốc đặc biệt', ['qx-a', 'qx-b']],
      ['2', 'Nhóm thu phí lớn', []],
      ['3', 'Kháng sinh', ['qx-c']],
      ['', 'Quyền khác', ['qx-d']],
    ]);
    expect(selected).toEqual(['qx-a', 'qx-c', 'qx-d']);
    expect(groups[0].leaves[0]).toEqual({ id: 'qx-a', text: 'Thuốc gây nghiện', value: 'GN' });
    expect(authorityTreeFromRows(null)).toEqual({ groups: [], selected: [] });
    expect(authorityTreeFromRows('x')).toEqual({ groups: [], selected: [] });
  });

  it('authorityListCsv: nguyen getCheckedNodes (id nhom truoc la da chon, thu tu cay)', () => {
    const { groups } = authorityTreeFromRows(rows);
    expect(authorityListCsv(groups, ['qx-c', 'qx-a'])).toBe('1,qx-a,3,qx-c');
    expect(authorityListCsv(groups, ['qx-b', 'qx-a'])).toBe('1,qx-a,qx-b');
    // La khong thuoc nhom nao: khong gui id nhom gia.
    expect(authorityListCsv(groups, ['qx-d'])).toBe('qx-d');
    // Rong tuong minh = xoa het (PListOrClear); id la/gia bi loai.
    expect(authorityListCsv(groups, [])).toBe('');
    expect(authorityListCsv(groups, ['guid-go-tay', '2'])).toBe('');
  });

  it('page: assignment flag, khong prompt/form/submit gia, dot-1520 mo GetGridQx', () => {
    expect(page).toContain("listAction: 'SysMedicineAuthorityRelation_GetGridJson'");
    expect(page).toContain('medicineAuthorityAssignment: true');
    expect(page).not.toContain('promptField');
    expect(page).not.toContain('rowActions');
    expect(page).not.toContain('SysMedicineAuthorityRelation_SubmitForm');
    expect(page).not.toContain('SysMedicineAuthorityRelation_GetFormJson');
    expect(page).toContain('GetGridQx');
    expect(page).toContain('Quyền đã gán');
    expect(page).not.toContain('Chưa mở ở cổng mới');
  });

  it('client: wire dung endpoint/allowlist, payload {gh, AuthorityList}, khong GUID raw', () => {
    expect(actions).toContain("'SysMedicineAuthorityRelation_GetAuthorityList': 'rows'");
    expect(actions).toContain("'SysMedicineAuthorityRelation_UpdateAuthority': 'ack'");
    expect(client).toContain(
      "bffGet('SysMedicineAuthorityRelation_GetAuthorityList', { gh })",
    );
    expect(client).toContain(
      "bffPost('SysMedicineAuthorityRelation_UpdateAuthority', {",
    );
    expect(client).toContain('AuthorityList: authorityListCsv(authGroups, authSelected)');
    expect(client).toContain('Gán quyền');
    expect(client).toContain('Lưu gán quyền');
    // Hien ten (ma quyen), khong render id la GUID.
    expect(client).toContain("l.value ? `${l.text} (${l.value})` : l.text");
    expect(client).not.toContain('>{l.id}<');
    // Thieu gh / chua tai xong thi khong luu; bo tich het phai xac nhan xoa.
    expect(client).toContain('Vui lòng chọn nhân viên có mã nhân viên để gán quyền');
    expect(client).toContain('lưu sẽ xóa hết ủy quyền thuốc');
    expect(client).toContain('disabled={authLoading || !authLoaded}');
  });
});
