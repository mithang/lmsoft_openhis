import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseCodeSelectorOptions } from '@/lib/code-selector';

/**
 * Vòng 51 S4: typed fail-closed họ selector mã nghiệp vụ
 * (parseCodeSelectorOptions — jx/dlCode/sfdlCode/sfflCode/zxks/
 * sqlx/zdlx/CategoryCode/gh nhân viên…), ngoài họ cây
 * tree-node/items-type-tree/parent-tree của S1. Trước đây payload
 * hỏng -> [] như rỗng thật, dòng thiếu mã/tên bị bỏ, field sai kiểu
 * bị ép '' rồi lùi dự phòng, trùng mã khác tên bị giấu. Nay ném lỗi
 * rõ; caller BaseCrudClient.loadCodeSelectors đã có try/catch ->
 * trạng thái 'error' + nút tải lại (đã nối qua hàm lib này).
 * Giữ nguyên []/0/null thật.
 */
const ERR = 'Dữ liệu danh sách chọn mã không hợp lệ';
const jxSpec = { valueFields: ['jxCode'], labelFields: ['jxmc'] };
const treeSpec = { valueFields: ['id', 'value'], labelFields: ['text'], tree: true };

describe('round51 S4 parseCodeSelectorOptions typed fail-closed', () => {
  it('entity đúng kiểu: nhãn Tên (mã), field lạ bỏ qua, trim như cũ', () => {
    expect(
      parseCodeSelectorOptions(
        [
          { jxId: 7, jxCode: ' 1 ', jxmc: ' Viên nén ' },
          { jxId: 8, jxCode: '2', jxmc: 'Viên nang' },
        ],
        jxSpec,
      ),
    ).toEqual([
      { value: '1', label: 'Viên nén (1)', name: 'Viên nén', parentId: '', depth: 0 },
      { value: '2', label: 'Viên nang (2)', name: 'Viên nang', parentId: '', depth: 0 },
    ]);
  });

  it('[] thật giữ nguyên, không lẫn với payload hỏng', () => {
    expect(parseCodeSelectorOptions([], jxSpec)).toEqual([]);
    expect(parseCodeSelectorOptions([], treeSpec)).toEqual([]);
  });

  it('mã số 0 giữ nguyên, parentId 0/null/thiếu là gốc, cây cha trước con', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: '0101', text: 'Thuốc kháng sinh', value: '0101', parentId: '01' },
        { id: 0, text: 'Gốc số 0', value: 0, parentId: 0 },
        { id: '01', text: 'Thuốc', value: '01', parentId: null },
        { id: '02', text: 'Xét nghiệm', value: '02' },
      ],
      treeSpec,
    );
    expect(opts.map((o) => [o.value, o.parentId, o.depth])).toEqual([
      ['0', '', 0],
      ['01', '', 0],
      ['0101', '01', 1],
      ['02', '', 0],
    ]);
    expect(opts[0].label).toBe('Gốc số 0 (0)');
  });

  it('field null/thiếu/rỗng lùi dự phòng; trùng giống hệt gộp một', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: null, value: 'A', text: 'Tên A', parentId: '' },
        { id: 'A', value: 'A', text: 'Tên A', ParentId: '0' },
        { id: '', value: 'B', text: 'Tên B', parentId: undefined },
      ],
      treeSpec,
    );
    expect(opts.map((o) => o.value)).toEqual(['A', 'B']);
  });

  it('parentId lạ/tự trỏ/chu trình vẫn coi như gốc, không mất node', () => {
    const opts = parseCodeSelectorOptions(
      [
        { id: '03', text: 'Mồ côi cha', value: '03', parentId: '99' },
        { id: '04', text: 'Tự trỏ', value: '04', parentId: '04' },
        { id: '05', text: 'Chu trình A', value: '05', parentId: '06' },
        { id: '06', text: 'Chu trình B', value: '06', parentId: '05' },
      ],
      treeSpec,
    );
    expect(opts.map((o) => o.value).sort()).toEqual(['03', '04', '05', '06']);
  });

  it('data không phải mảng -> ném lỗi, không [] giả ready', () => {
    for (const bad of [undefined, null, {}, { rows: [] }, 'A', 0, true]) {
      expect(() => parseCodeSelectorOptions(bad, jxSpec), String(bad)).toThrow(ERR);
    }
  });

  it('mảng thưa/gắn thuộc tính riêng -> ném lỗi', () => {
    const sparse: unknown[] = [];
    sparse[1] = { jxCode: '1', jxmc: 'Viên nén' };
    expect(() => parseCodeSelectorOptions(sparse, jxSpec)).toThrow(ERR);
    const extra = [{ jxCode: '1', jxmc: 'Viên nén' }] as unknown[] & { count?: number };
    extra.count = 1;
    expect(() => parseCodeSelectorOptions(extra, jxSpec)).toThrow(ERR);
  });

  it('dòng không phải bản ghi thuần -> ném lỗi, không bỏ im lặng', () => {
    class Row {
      jxCode = '1';
      jxmc = 'Viên nén';
    }
    const inherited = Object.create({ jxCode: '1', jxmc: 'Viên nén' }) as object;
    for (const bad of [
      [null],
      ['1'],
      [42],
      [true],
      [[{ jxCode: '1', jxmc: 'Viên nén' }]],
      [new Date(0)],
      [new Row()],
      [inherited],
      [{ jxCode: '1', jxmc: 'Viên nén' }, null],
    ]) {
      expect(() => parseCodeSelectorOptions(bad, jxSpec)).toThrow(ERR);
    }
    const nullProto = Object.assign(Object.create(null) as object, {
      jxCode: '1',
      jxmc: 'Viên nén',
    });
    expect(parseCodeSelectorOptions([nullProto], jxSpec)).toHaveLength(1);
  });

  it('thiếu/rỗng mã hoặc tên ở bất kỳ dòng nào -> ném lỗi', () => {
    for (const bad of [
      [{}],
      [{ jxmc: 'Viên nén' }],
      [{ jxCode: '1' }],
      [{ jxCode: '', jxmc: 'Viên nén' }],
      [{ jxCode: '  ', jxmc: 'Viên nén' }],
      [{ jxCode: null, jxmc: 'Viên nén' }],
      [{ jxCode: '1', jxmc: '' }],
      [{ jxCode: '1', jxmc: null }],
      [
        { jxCode: '1', jxmc: 'Viên nén' },
        { jxCode: '2', jxmc: '' },
      ],
    ]) {
      expect(() => parseCodeSelectorOptions(bad, jxSpec)).toThrow(ERR);
    }
  });

  it('field mã/tên/parentId sai kiểu -> ném lỗi, kể cả field dự phòng không chọn', () => {
    for (const v of [true, {}, [], Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => parseCodeSelectorOptions([{ jxCode: v, jxmc: 'X' }], jxSpec)).toThrow(ERR);
      expect(() => parseCodeSelectorOptions([{ jxCode: '1', jxmc: v }], jxSpec)).toThrow(ERR);
      expect(
        () => parseCodeSelectorOptions([{ id: 'A', value: v, text: 'X' }], treeSpec),
      ).toThrow(ERR);
      expect(
        () =>
          parseCodeSelectorOptions(
            [{ id: 'A', value: 'A', text: 'X', parentId: v }],
            treeSpec,
          ),
      ).toThrow(ERR);
    }
  });

  it('id khác value / parentId khác ParentId là danh tính mơ hồ -> ném lỗi', () => {
    expect(() =>
      parseCodeSelectorOptions([{ id: 'GUID', value: 'A', text: 'X' }], treeSpec),
    ).toThrow(ERR);
    expect(() =>
      parseCodeSelectorOptions(
        [{ id: 'A', value: 'A', text: 'X', parentId: 'P1', ParentId: 'P2' }],
        treeSpec,
      ),
    ).toThrow(ERR);
  });

  it('trùng mã khác tên hoặc khác cha -> ném lỗi, không giấu dòng', () => {
    expect(() =>
      parseCodeSelectorOptions(
        [
          { jxCode: '1', jxmc: 'Viên nén' },
          { jxCode: '1', jxmc: 'Tên khác' },
        ],
        jxSpec,
      ),
    ).toThrow(ERR);
    expect(() =>
      parseCodeSelectorOptions(
        [
          { id: 'A', value: 'A', text: 'X', parentId: 'P1' },
          { id: 'A', value: 'A', text: 'X', parentId: 'P2' },
        ],
        treeSpec,
      ),
    ).toThrow(ERR);
  });

  it('spec hỏng (thiếu field/trùng field/tree sai kiểu) -> ném lỗi', () => {
    const rows = [{ jxCode: '1', jxmc: 'Viên nén' }];
    for (const badSpec of [
      null,
      {},
      { valueFields: [], labelFields: ['jxmc'] },
      { valueFields: ['jxCode'], labelFields: [] },
      { valueFields: ['jxCode', 'jxCode'], labelFields: ['jxmc'] },
      { valueFields: [''], labelFields: ['jxmc'] },
      { valueFields: ['jxCode'], labelFields: ['jxmc'], tree: 'yes' },
    ]) {
      expect(() =>
        parseCodeSelectorOptions(rows, badSpec as never),
      ).toThrow(ERR);
    }
  });

  it('đã nối caller: BaseCrudClient bọc try/catch -> error, không sửa component', () => {
    const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
    const client = readFileSync(join(root, 'src/components/BaseCrudClient.tsx'), 'utf8');
    expect(client).toContain('parseCodeSelectorOptions(data, spec)');
    expect(client).toContain("[f.name]: 'error'");
    const lib = readFileSync(join(root, 'src/lib/code-selector.ts'), 'utf8');
    expect(lib).toContain('CODE_SELECTOR_ERR');
  });
});
