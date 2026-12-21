import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  antibioticAckId,
  authorityGridRowsFromRows,
  authorityTreeFromRows,
  dutySelectionFromRows,
  empowermentFromRows,
  identityText,
  knownFlagCellLabel,
  knownSelectCellLabel,
  liveOptionsFromRows,
  normalizeRows,
  rowActionVisible,
  selectedIdList,
} from '@/components/BaseCrudClient';

// dot-2053 partial-fix17: String(...) còn lại BaseCrudClient —
// identity/mã/nhãn object/mảng/bool/không hữu hạn không thành
// '[object Object]'/'1'/'true'/'Infinity' chọn/gửi/ghi được.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2053 Base HOSP identityText + options/duty/authority', () => {
  it('identityText chỉ chuỗi trim/số hữu hạn', () => {
    expect(identityText(' A1 ')).toBe('A1');
    expect(identityText(7)).toBe('7');
    expect(identityText(0)).toBe('0');
    for (const v of [{}, ['A1'], true, false, Infinity, NaN, null, undefined])
      expect(identityText(v)).toBe('');
  });

  it('liveOptions bỏ mã/nhãn rác, giữ scalar + dedupe trim', () => {
    expect(
      liveOptionsFromRows([
        { id: {}, text: 'x' },
        { id: ['1'], text: 'x' },
        { id: true, text: 'x' },
        { id: '2', text: {} },
        { id: ' 3 ', text: ' Ba ' },
        { id: 3, text: 'trùng' },
        { id: 4, text: 'Bốn' },
      ]),
    ).toEqual([
      { value: '3', label: 'Ba' },
      { value: '4', label: 'Bốn' },
    ]);
  });

  it('duty/authority checkstate bool/mảng không thành đã gán; id rác bỏ', () => {
    const duty = dutySelectionFromRows([
      { id: 'D1', text: 'Một', checkstate: true },
      { id: 'D2', text: 'Hai', checkstate: [1] },
      { id: 'D3', text: 'Ba', checkstate: 2 },
      { id: {}, text: 'Rác', checkstate: 1 },
      { id: 'D4', text: {}, checkstate: 1 },
    ]);
    expect(duty.options.map((o) => o.id)).toEqual(['D1', 'D2', 'D3']);
    expect(duty.selected).toEqual(['D3']);

    const auth = authorityTreeFromRows([
      { id: 1, text: 'Nhóm', parentId: null },
      { id: 'L1', text: 'Lá 1', parentId: 1, value: 'QX1', checkstate: true },
      { id: 'L2', text: 'Lá 2', parentId: {}, value: {}, checkstate: 1 },
      { id: {}, text: 'Rác', parentId: 1, checkstate: 1 },
    ]);
    expect(auth.groups[0].leaves.map((l) => l.id)).toEqual(['L1']);
    // Lá parentId rác rơi Quyền khác, giữ selected; value rác -> ''.
    expect(auth.groups[1].text).toBe('Quyền khác');
    expect(auth.groups[1].leaves[0].value).toBe('');
    expect(auth.selected).toEqual(['L2']);
  });

  it('authorityGrid/empowerment/ackId scalar', () => {
    expect(
      authorityGridRowsFromRows([{ name: {}, qxCode: true, qxmc: ' Quyền ' }]),
    ).toEqual([{ name: '', qxCode: '', qxmc: 'Quyền' }]);
    const emp = empowermentFromRows(
      [{ yfbmCode: {} }, { yfbmCode: ' KD1 ' }],
      [{ yfbmCode: ['KD1'] }, { yfbmCode: 'KD1' }],
    );
    expect(emp.depts.map((d) => d.yfbmCode)).toEqual(['KD1']);
    expect(emp.selected).toEqual(['KD1']);
    expect(antibioticAckId({ result: { id: {} } })).toBe('');
    expect(antibioticAckId({ result: { id: true } })).toBe('');
    expect(antibioticAckId({ result: { id: 12 } })).toBe('12');
  });
});

describe('dot-2053 Base HOSP nhãn/gate/action/normalize', () => {
  it('knownSelect: mảng không khớp nhãn, Gender bool giữ', () => {
    const opts = [
      { value: '1', label: 'Một' },
      { value: 'true', label: 'Nam' },
    ];
    expect(knownSelectCellLabel('mzzybz', ['1'], opts)).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', ' 1 ', opts)).toBe('Một');
    expect(knownSelectCellLabel('Gender', true, opts)).toBe('Nam');
    expect(knownSelectCellLabel('Gender', ['true'], opts)).toBeUndefined();
  });

  it('knownFlag: zt/OrganizeId/checkstate/isSynch rác không nhãn giả', () => {
    expect(knownFlagCellLabel('Locked', false, { zt: ['1'] })).toBe('Vô hiệu');
    expect(knownFlagCellLabel('Locked', false, { zt: '1' })).toBe('Bình thường');
    expect(knownFlagCellLabel('AllowEdit', '', { OrganizeId: {} })).toBe('Không');
    expect(knownFlagCellLabel('OrganizeId', {})).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', true)).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', [2])).toBeUndefined();
    expect(knownFlagCellLabel('checkstate', '2')).toBe('Đã gán');
    expect(knownFlagCellLabel('isSynch', [1])).toBeUndefined();
  });

  it('rowActionVisible/selectedIdList canonical', () => {
    const a = { label: 'x', action: 'Y', showWhen: [{ field: 'ismx', equals: '1' }] };
    expect(rowActionVisible(a, { ismx: ['1'] })).toBe(false);
    expect(rowActionVisible(a, { ismx: ' 1 ' })).toBe(true);
    expect(selectedIdList(['12', '1e2', '0x10', '+5', '5.0', ' 7 '])).toEqual([12, 7]);
  });

  it('normalizeRows fail-closed dòng/total rác (dot-2177), đúng spec giữ', () => {
    // dot-2177 (partial-fix130): hết lọc lặng/lùi tổng/Math.max —
    // dòng không-object, records hỏng hoặc < rows.length là lỗi
    // tường minh; [] thật và records chuỗi nguyên giữ nguyên.
    expect(() => normalizeRows([{ Id: 1 }, null, 'x', [1], 5])).toThrow(
      'dòng dữ liệu không hợp lệ',
    );
    expect(() => normalizeRows({ rows: [{ Id: 1 }, null], records: {} })).toThrow(
      'dòng dữ liệu không hợp lệ',
    );
    expect(normalizeRows({ rows: [{ Id: 1 }], records: '42' }).total).toBe(42);
    expect(() => normalizeRows({ rows: [{ Id: 1 }], records: Infinity })).toThrow(
      'tổng số bản ghi không hợp lệ',
    );
    expect(() => normalizeRows({ rows: [{ Id: 1 }, { Id: 2 }], records: 1 })).toThrow(
      'tổng số bản ghi không hợp lệ',
    );
    expect(normalizeRows([])).toEqual({ rows: [], total: 0 });
  });

  it('fmt/delete/empowerment/gh/row-id có guard (needle)', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain('dot-2053: fmt là nền identity/payload');
    expect(s).not.toContain('if (typeof v === \'object\') return JSON.stringify(v);');
    expect(s).toContain('Không xác định được bản ghi để xóa');
    expect(s).toContain('Không xác định được thuốc để ủy quyền khoa dược');
    expect(s).toContain('const gh = identityText(row.gh)');
    expect(s).toContain("identityText(row[idField]) || 'row'");
    expect(s).not.toContain("String(row[idField])");
    expect(s).not.toContain("String(row.gh");
  });
});
