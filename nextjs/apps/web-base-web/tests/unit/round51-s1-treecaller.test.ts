import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  isKnownItemsType,
  itemsTypeDisplayLabel,
  parseItemsTypeTree,
} from '@/lib/items-type-tree';
import {
  excludeSelfAndDescendants,
  isKnownParent,
  parentDisplayLabel,
  parseParentTree,
} from '@/lib/parent-tree';

/**
 * Vòng 51 S1 — nối parseTreeNodeRows (vòng 50 S4, fail-closed) vào
 * parseItemsTypeTree + parseParentTree đúng đề xuất
 * docs/round50-s4-workflow.md. Payload lệch spec nay ném lỗi để catch
 * sẵn có của BaseCrudClient đưa về trạng thái 'error' + nút tải lại,
 * thay cây trống 'ready' giả / bỏ dòng im lặng như trước. Fallback
 * hiển thị giữ nguyên: loại từ điển tên rỗng lùi mã rồi id; cấp cha
 * tên rỗng hiện 'Chưa đặt tên'.
 */
const ERR = 'Dữ liệu cây lựa chọn không hợp lệ';
const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('vòng 51 S1 parseItemsTypeTree qua parseTreeNodeRows', () => {
  it('cây hợp lệ: cha trước con, thụt cấp, nhãn Tên (Code), value là Id thật', () => {
    const options = parseItemsTypeTree([
      { id: 'id-con', text: 'Loại con', value: 'ConCode', parentId: 'id-cha' },
      { id: 'id-cha', text: 'Loại cha', value: 'ChaCode', parentId: null },
      { id: 'id-goc2', text: 'Gốc hai', value: 'Goc2', parentId: '' },
      { id: 'id-chau', text: 'Cháu', value: 'ChauCode', parentId: 'id-con' },
    ]);
    expect(options.map((o) => [o.value, o.depth])).toEqual([
      ['id-cha', 0],
      ['id-con', 1],
      ['id-chau', 2],
      ['id-goc2', 0],
    ]);
    expect(options[1].label).toBe('— Loại con (ConCode)');
    expect(isKnownItemsType(options, 'id-con')).toBe(true);
    expect(isKnownItemsType(options, 'ConCode')).toBe(false);
    expect(itemsTypeDisplayLabel(options, 'id-con')).toBe('Loại con (ConCode)');
  });

  it('fallback hiển thị cũ: tên rỗng lùi mã, không mã lùi id; field rỗng lùi dự phòng', () => {
    const options = parseItemsTypeTree([
      { id: 'a', text: '', value: 'ACode', parentId: null },
      { id: 'b', text: null, value: null, parentId: '0' },
      { id: '', Id: 'c', text: '', Name: 'Tên dự phòng', value: '', Code: 'CCode', parentId: 0 },
    ]);
    expect(options.map((o) => [o.value, o.name, o.code, o.depth])).toEqual([
      ['a', 'ACode', 'ACode', 0],
      ['b', 'b', '', 0],
      ['c', 'Tên dự phòng', 'CCode', 0],
    ]);
    expect(options[2].label).toBe('Tên dự phòng (CCode)');
  });

  it('mồ côi/tự trỏ/chu trình vẫn lên gốc không mất node; trùng giống hệt gộp một', () => {
    const options = parseItemsTypeTree([
      { id: 'a', text: 'A', value: 'A', parentId: 'b' },
      { id: 'b', text: 'B', value: 'B', parentId: 'a' },
      { id: 'a', text: 'A', value: 'A', parentId: 'b' },
      { id: 'c', text: 'C', value: 'C', parentId: 'khong-ton-tai' },
      { id: 'd', text: 'D', value: 'D', parentId: 'd' },
    ]);
    expect(options.map((o) => o.value).sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(parseItemsTypeTree([])).toEqual([]);
  });

  it('payload lệch spec ném lỗi rõ thay []/bỏ dòng im lặng', () => {
    const bad: unknown[] = [
      null,
      undefined,
      {},
      'x',
      42,
      [null],
      ['rác'],
      [{ text: 'Thiếu id', value: 'X', parentId: null }],
      [{ id: '', text: 'Id rỗng', value: 'X', parentId: null }],
      [{ id: { a: 1 }, text: 'X' }],
      [{ id: true, text: 'X' }],
      [{ id: Infinity, text: 'X' }],
      [{ id: '1', text: { b: 2 }, value: 'X' }],
      [{ id: '1', text: 'Tên', value: { c: 1 } }],
      [{ id: '1', text: 'Tên', value: 'X', parentId: NaN }],
      // Trùng id khác tên/mã/cha: danh tính mơ hồ, không giữ dòng đầu.
      [
        { id: 'a', text: 'A', value: 'A', parentId: null },
        { id: 'a', text: 'A trùng', value: 'A2', parentId: null },
      ],
    ];
    for (const payload of bad) {
      expect(() => parseItemsTypeTree(payload), JSON.stringify(payload)).toThrow(ERR);
    }
  });
});

describe('vòng 51 S1 parseParentTree qua parseTreeNodeRows', () => {
  it('cây hợp lệ: cha trước con, thụt cấp, parentId gốc chuẩn hóa rỗng', () => {
    const options = parseParentTree([
      { id: 'con', text: 'Khoa con', value: 'con', parentId: 'cha' },
      { id: 'cha', text: 'Khoa cha', value: 'cha', parentId: null },
      { id: 'chau', text: 'Khoa cháu', value: 'chau', parentId: 'con' },
      { id: 12, text: 'Nhóm phí', value: 12, parentId: 0 },
      { id: 'goc0', text: 'Gốc không', value: 'goc0', parentId: '0' },
    ]);
    expect(options.map((o) => [o.value, o.label, o.parentId, o.depth])).toEqual([
      ['cha', 'Khoa cha', '', 0],
      ['con', '— Khoa con', 'cha', 1],
      ['chau', '— — Khoa cháu', 'con', 2],
      ['12', 'Nhóm phí', '', 0],
      ['goc0', 'Gốc không', '', 0],
    ]);
    expect(excludeSelfAndDescendants(options, 'cha').map((o) => o.value)).toEqual([
      '12',
      'goc0',
    ]);
    expect(isKnownParent(options, 'con')).toBe(true);
    expect(parentDisplayLabel(options, 'con')).toBe('Khoa con');
  });

  it("fallback hiển thị cũ: tên rỗng hiện 'Chưa đặt tên', không lộ GUID thô", () => {
    const guid = '11111111-2222-3333-4444-555555555555';
    const options = parseParentTree([
      { id: guid, text: '', value: guid, parentId: null },
      { id: '', Id: 'du-phong', text: '', Name: 'Tên dự phòng', value: 'du-phong', parentId: null },
    ]);
    expect(options[0].label).toBe('Chưa đặt tên');
    expect(options[0].label).not.toContain(guid);
    expect(options[1].label).toBe('Tên dự phòng');
    expect(parseParentTree([])).toEqual([]);
  });

  it('mồ côi/tự trỏ/chu trình vẫn lên gốc không mất node; trùng giống hệt gộp một', () => {
    const options = parseParentTree([
      { id: 'a', text: 'A', value: 'a', parentId: 'b' },
      { id: 'b', text: 'B', value: 'b', parentId: 'a' },
      { id: 'a', text: 'A', value: 'a', parentId: 'b' },
      { id: 'c', text: 'C mồ côi', value: 'c', parentId: 'khong-ton-tai' },
      { id: 'd', text: 'D tự trỏ', value: 'd', parentId: 'd' },
    ]);
    expect(options.map((o) => o.value).sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('payload lệch spec ném lỗi rõ thay []/bỏ dòng im lặng', () => {
    const bad: unknown[] = [
      null,
      undefined,
      { rows: [] },
      'x',
      [null],
      ['rác'],
      [{ text: 'Thiếu id' }],
      [{ id: { a: 1 }, text: 'X' }],
      [{ id: ' A ', text: { b: 2 } }],
      [{ id: true, text: 'Y' }],
      [{ id: '1', text: 'Tên', value: { c: 1 } }],
      [{ id: '1', text: 'Tên', parentId: false }],
      [
        { id: 'a', text: 'A', value: 'a', parentId: null },
        { id: 'a', text: 'A trùng', value: 'a', parentId: null },
      ],
    ];
    for (const payload of bad) {
      expect(() => parseParentTree(payload), JSON.stringify(payload)).toThrow(ERR);
    }
  });
});

describe('vòng 51 S1 điểm nối và catch sẵn có của BaseCrudClient', () => {
  it('hai parser gọi parseTreeNodeRows; BaseCrudClient giữ catch error + tải lại', () => {
    expect(readApp('src/lib/items-type-tree.ts')).toContain(
      "import { parseTreeNodeRows } from './tree-node-schema';",
    );
    expect(readApp('src/lib/items-type-tree.ts')).toContain('parseTreeNodeRows(data)');
    expect(readApp('src/lib/parent-tree.ts')).toContain(
      "import { parseTreeNodeRows } from './tree-node-schema';",
    );
    expect(readApp('src/lib/parent-tree.ts')).toContain('parseTreeNodeRows(data)');
    const client = readApp('src/components/BaseCrudClient.tsx');
    // Lỗi parse rơi vào catch sẵn có: options [] + 'error' (có nút tải
    // lại ở tầng hiển thị), không cần sửa BaseCrudClient vòng này.
    expect(client).toContain('setTreeOptions(parseItemsTypeTree(data));');
    expect(client).toContain("setTreeState('error');");
    expect(client).toContain('setParentOptions(parseParentTree(data));');
    expect(client).toContain("setParentState('error');");
  });
});
