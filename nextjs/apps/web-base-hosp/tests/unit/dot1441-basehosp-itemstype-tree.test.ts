// dot-1441: cay chon loai ItemsType cho tu-dien BaseHosp (residual
// dot-1436/1399). Goc HOSP ItemsData/Index: chua chon nut cay thi chan
// tim/them/sua, chon nut -> GetGridJson {itemId: node.id}, submit ep
// ItemId=node.id. API ItemsType_GetTreeJson tra Node{id=GUID Sys_Items,
// text=Name, value=Code, parentId} — value la Code, dung lam ItemId la
// sai; phai lay id that tu API, khong hardcode GUID.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  flattenItemsTypeTree,
  itemsDataConfigForType,
  itemsTypeNodesFromData,
} from '@/components/ItemsDataByType';
import { BASE_READ_ACTIONS } from '@/lib/base-actions';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const GUID_A = 'aaaaaaaa-1111-2222-3333-444444444444';
const GUID_B = 'bbbbbbbb-1111-2222-3333-444444444444';

describe('dot-1441 itemsTypeNodesFromData: id that, value=Code', () => {
  it('lay id lam khoa, value chi la code hien thi; bo nut hong/trung', () => {
    const nodes = itemsTypeNodesFromData([
      { id: GUID_A, text: 'Chức danh', value: 'DoctorTitle', parentId: null, hasChildren: true },
      { id: GUID_B, text: 'Loại con', value: 'ChildCode', parentId: GUID_A },
      { id: GUID_A, text: 'Trùng', value: 'Dup', parentId: null },
      { id: '', text: 'Thiếu id', value: 'X' },
      { id: 'x', text: '  ', value: 'Y' },
      null,
      'junk',
    ]);
    expect(nodes).toEqual([
      { id: GUID_A, text: 'Chức danh', code: 'DoctorTitle', parentId: '' },
      { id: GUID_B, text: 'Loại con', code: 'ChildCode', parentId: GUID_A },
    ]);
    expect(itemsTypeNodesFromData(null)).toEqual([]);
    expect(itemsTypeNodesFromData({ rows: [] })).toEqual([]);
  });

  it('flatten: DFS thut le, mo coi/vong lap van hien', () => {
    const flat = flattenItemsTypeTree([
      { id: 'c', text: 'Con', code: '', parentId: 'a' },
      { id: 'a', text: 'Cha', code: '', parentId: '' },
      { id: 'b', text: 'Goc 2', code: '', parentId: '0' },
      { id: 'o', text: 'Mo coi', code: '', parentId: 'khong-co' },
      { id: 'x', text: 'Vong X', code: '', parentId: 'y' },
      { id: 'y', text: 'Vong Y', code: '', parentId: 'x' },
    ]);
    expect(flat.map((f) => [f.node.id, f.depth])).toEqual([
      ['a', 0],
      ['c', 1],
      ['b', 0],
      ['o', 0],
      ['x', 0],
      ['y', 1],
    ]);
  });
});

describe('dot-1441 config loc theo loai da chon', () => {
  it('fixedParams.itemId = node.id (GUID), khong phai Code; ItemId dien san + required', () => {
    const cfg = itemsDataConfigForType({
      id: GUID_A,
      text: 'Chức danh',
      code: 'DoctorTitle',
      parentId: '',
    });
    expect(cfg.listAction).toBe('ItemsData_GetGridJson');
    expect(cfg.fixedParams).toEqual({ itemId: GUID_A });
    expect(cfg.fixedParams?.itemId).not.toBe('DoctorTitle');
    const itemId = cfg.fields.find((f) => f.name === 'ItemId');
    expect(itemId?.required).toBe(true);
    expect(itemId?.defaultValue).toBe(GUID_A);
    // Note dung ca them moi lan sua (verify dot-1436 conditional)
    expect(cfg.note).toContain('khi thêm mới hoặc sửa, ItemId đều bắt buộc');
    expect(cfg.note).toContain('Chức danh');
    expect(cfg.formAction).toBe('ItemsData_GetFormJson');
    expect(cfg.submitAction).toBe('ItemsData_SubmitForm');
  });

  it('doi loai -> config doi itemId theo (khong dinh GUID cu)', () => {
    const a = itemsDataConfigForType({ id: GUID_A, text: 'A', code: 'A', parentId: '' });
    const b = itemsDataConfigForType({ id: GUID_B, text: 'B', code: 'B', parentId: '' });
    expect(a.fixedParams?.itemId).toBe(GUID_A);
    expect(b.fixedParams?.itemId).toBe(GUID_B);
  });
});

describe('dot-1441 wire cay + BFF allowlist san co', () => {
  it('allowlist BaseHosp da co ItemsType_GetTreeJson (khong sua ngoai app)', () => {
    expect(BASE_READ_ACTIONS['ItemsType_GetTreeJson']).toBe('rows'); // dot-2125: spec List<Node>
    expect(BASE_READ_ACTIONS['ItemsData_GetGridJson']).toBeDefined();
  });

  it('component: fetch cay, bat buoc chon nhu goc, loi tieng Viet co tai lai', () => {
    const src = readApp('src/components/ItemsDataByType.tsx');
    expect(src).toContain('/api/base?action=ItemsType_GetTreeJson');
    // Chua chon: khong render CRUD (khong list toan bo, khong them), bao nhu goc
    expect(src).toContain('Vui lòng chọn nhóm từ điển lớn bên trái trước.');
    expect(src).toContain('{selected ? (');
    expect(src).toContain('<BaseCrudClient key={selected.id} config={itemsDataConfigForType(selected)} />');
    // Khong option Tat ca (goc bat buoc chon)
    expect(src).not.toContain('Tất cả');
    // Loi load: thong bao tieng Viet + nut tai lai, khong vo trang
    expect(src).toContain('Không tải được cây loại từ điển');
    expect(src).toContain('Tải lại cây loại từ điển');
    expect(src).toContain('Chưa có loại từ điển nào');
    // Khong hardcode GUID trong component/page
    const guidRe = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    expect(src).not.toMatch(guidRe);
    expect(readApp('src/app/tu-dien/page.tsx')).not.toMatch(guidRe);
    expect(readApp('src/app/tu-dien/page.tsx')).toContain('<ItemsDataByType />');
  });
});
