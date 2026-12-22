import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  applicationOptionsFromData,
  authOrganizeNodesFromData,
  buildUpdateAuthOrganizePayload,
} from '@/app/to-chuc/ung-dung/ApplicationOrganizeAuth';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '@/lib/base-actions';

/**
 * dot-2394 (vòng 5, A012/A014 + A090/A091 verify386):
 * - Gốc Areas/Sys Application/Index btn_authorg -> Organizes?keyValue=Id
 *   (modal 400x520 "Ủy quyền cơ sở", chưa chọn dòng -> "Vui lòng chọn
 *   một bản ghi"); Organizes.cshtml treeview showcheck
 *   /Sys/Organize/GetAuthOrganizeList {appid:keyValue}, submit
 *   POST UpdateAuthOrganizeList?keyValue= {orgList:String(checkedNodes)}.
 *   OrganizeController.GetAuthOrganizeList (Areas): mọi tổ chức zt=1,
 *   TreeViewModel{id=Id,text=Name,value=Code,parentId=null,showcheck,
 *   checkstate=Count(đã ủy quyền),hasChildren=false} — danh sách phẳng.
 *   HOSP.API Organize_GetAuthOrganizeList (appid) + Application_
 *   UpdateAuthOrganizeList {keyValue,orgList[]} đã có, API chặn orgList
 *   rỗng ("Vui lòng chọn tổ chức được ủy quyền.") thay success giả gốc.
 * - Gốc Areas/Sys ItemsType/Form: ParentId bindSelect
 *   /Sys/ItemsType/GetTreeSelectJson (A091), option rỗng
 *   "==Vui lòng chọn==", nhãn "Cấp trên:"; API Node{id=Id,text=Name,
 *   value=Id,parentId=ParentId} từ GetValidList.
 * - A090 GetTreeJson caller gốc là ItemsData/Index cây trái, đã nối ở
 *   /tu-dien qua ItemsDataByType (dot-1441) — không nhân bản vào
 *   /tu-dien/loai-tu-dien (trang đó gốc dùng GetTreeGridJson + Form
 *   GetTreeSelectJson).
 */
const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot2394 A012 authOrganizeNodesFromData', () => {
  it('phẳng parentId=null, checked theo checkstate Count, value=Code chỉ hiển thị', () => {
    expect(
      authOrganizeNodesFromData([
        { id: 'org-1', text: 'Bệnh viện A', value: 'BV01', parentId: null, checkstate: 1, showcheck: true, hasChildren: false },
        { id: ' org-2 ', text: ' Bệnh viện B ', value: 'BV02', parentId: null, checkstate: 0 },
        { id: 'org-3', text: 'Bệnh viện C', value: null, parentId: null, checkstate: '2' },
        { id: 'org-1', text: 'Trùng', value: 'X', checkstate: 1 },
        { id: '', text: 'Thiếu id', checkstate: 1 },
        { id: { x: 1 }, text: 'Id object', checkstate: 1 },
        { id: 'org-4', text: '  ', checkstate: 1 },
        null,
        'junk',
      ]),
    ).toEqual([
      { id: 'org-1', text: 'Bệnh viện A', code: 'BV01', checked: true },
      { id: 'org-2', text: 'Bệnh viện B', code: 'BV02', checked: false },
      { id: 'org-3', text: 'Bệnh viện C', code: '', checked: true },
    ]);
  });

  it('checkstate rác (true/0.5/"1e0"/"+1") không thành đã ủy quyền giả', () => {
    const nodes = authOrganizeNodesFromData([
      { id: 'a', text: 'A', checkstate: true },
      { id: 'b', text: 'B', checkstate: 0.5 },
      { id: 'c', text: 'C', checkstate: '1e0' },
      { id: 'd', text: 'D', checkstate: '+1' },
      { id: 'e', text: 'E', checkstate: -1 },
    ]);
    expect(nodes.map((n) => n.checked)).toEqual([false, false, false, false, false]);
    expect(authOrganizeNodesFromData(null)).toEqual([]);
    expect(authOrganizeNodesFromData({ rows: [] })).toEqual([]);
  });
});

describe('dot2394 A012 applicationOptionsFromData + A014 payload', () => {
  it('paged {rows,total}: Id/Name thật, bỏ trùng/thiếu, giữ total để cảnh báo cắt', () => {
    expect(
      applicationOptionsFromData({
        rows: [
          { Id: 'app-1', Name: 'HIS' },
          { Id: ' app-2 ', Name: ' EMR ' },
          { Id: 'app-1', Name: 'Trùng' },
          { Id: '', Name: 'Thiếu' },
          { Name: 'Không id' },
        ],
        total: 7,
      }),
    ).toEqual({
      options: [
        { id: 'app-1', name: 'HIS' },
        { id: 'app-2', name: 'EMR' },
      ],
      total: 7,
    });
    expect(applicationOptionsFromData(null)).toEqual({ options: [], total: 0 });
  });

  it('payload {keyValue, orgList[]} trim/dedupe; thiếu app hoặc rỗng tổ chức -> null (không gửi)', () => {
    expect(buildUpdateAuthOrganizePayload(' app-1 ', [' org-1 ', 'org-2', 'org-1', ''])).toEqual({
      keyValue: 'app-1',
      orgList: ['org-1', 'org-2'],
    });
    expect(buildUpdateAuthOrganizePayload('', ['org-1'])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('app-1', [])).toBeNull();
    expect(buildUpdateAuthOrganizePayload('app-1', [' ', ''])).toBeNull();
  });
});

describe('dot2394 UI caller thật trong 2 route được phép', () => {
  it('A012/A014: ung-dung gắn component, gọi đúng 3 action BFF, guard gốc', () => {
    const page = readApp('src/app/to-chuc/ung-dung/page.tsx');
    const comp = readApp('src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx');
    expect(page).toContain('ApplicationOrganizeAuth');
    expect(comp).toContain("action=Application_GetGridJson");
    expect(comp).toContain('Organize_GetAuthOrganizeList');
    expect(comp).toContain('appid');
    expect(comp).toContain('Application_UpdateAuthOrganizeList');
    expect(comp).toContain('Vui lòng chọn một bản ghi');
    expect(comp).toContain('Vui lòng chọn tổ chức được ủy quyền.');
    expect(comp).toContain('Ủy quyền cơ sở');
    expect(BASE_READ_ACTIONS['Organize_GetAuthOrganizeList']).toBe('rows');
    expect(BASE_WRITE_ACTIONS['Application_UpdateAuthOrganizeList']).toBe('ack');
  });

  it('A091: ParentId là select tree GetTreeSelectJson nhãn Cấp trên, ẩn khỏi bảng như grid gốc', () => {
    const page = readApp('src/app/tu-dien/loai-tu-dien/page.tsx');
    expect(page).toContain("name: 'ParentId'");
    expect(page).toContain("label: 'Cấp trên'");
    expect(page).toContain("type: 'select'");
    expect(page).toContain("optionsAction: 'ItemsType_GetTreeSelectJson'");
    expect(page).toContain('hideInTable: true');
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeSelectJson']).toBe('rows');
  });

  it('A090: caller thật đã có ở /tu-dien (ItemsDataByType), không nhân bản vào loai-tu-dien', () => {
    const itemsData = readApp('src/components/ItemsDataByType.tsx');
    const loaiPage = readApp('src/app/tu-dien/loai-tu-dien/page.tsx');
    expect(itemsData).toContain('action=ItemsType_GetTreeJson');
    expect(loaiPage).not.toContain('ItemsType_GetTreeJson');
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeJson']).toBe('rows');
  });
});
