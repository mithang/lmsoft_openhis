import { describe, expect, it } from 'vitest';
import { validateCombinationRead } from '@/lib/combination-read';

/**
 * dot-2492 (review 65 slice 1, A021 CatalogComparison/A029 Index/
 * A033 materialIndex/A034 projectIndex): 7 action đọc Combination
 * trước đây BFF không validate — gọi thẳng /api/base bỏ qua builder
 * UI (combination-config ép type/dataSource hợp lệ) thì:
 * - type thiếu/lạ ở lưới hệ thống: service chỉ xét yd/wd nên lặng
 *   lẽ thành qb (tất cả) — người gọi tưởng đã lọc đã/chưa đối mã;
 *   type ∉{101,102,201,301} ở đối chiếu danh mục: sql="" ->
 *   QueryWithPage SQL rỗng (lỗi/lưới rỗng giả).
 * - dataSource ∉{1,2}: switch service không case -> sql="" ->
 *   FindList rỗng/lỗi giả như thật.
 * - keyword/gjybdm/pzwh/ypmc/py object/mảng/bool: P() HOSP.API ép
 *   csv/true-false/JSON thành chuỗi tìm kiếm rác, lưới rỗng lặng lẽ.
 * - page/rows rác bị Page() ép thầm 1/15.
 * Validator ép fail-closed phía server (tiền lệ Gzyb dot-2456),
 * chỉ giữ tham số gốc lên upstream.
 */
const SYS = [
  'Combination_GetYpxxList',
  'Combination_GetClxxList',
  'Combination_GetXmxxList',
] as const;
const YB = [
  'Combination_GetYpypxxList',
  'Combination_GetYbclxxList',
  'Combination_GetYbxmxxList',
] as const;

describe('dot-2492 combination system grid read validator', () => {
  it('payload UI hợp lệ qua, trim keyword, giữ page/rows số', () => {
    for (const action of SYS) {
      const p: Record<string, unknown> = {
        type: 'yd',
        keyword: '  paracetamol ',
        page: '2',
        rows: '10',
      };
      expect(validateCombinationRead(action, p)).toBeNull();
      expect(p).toEqual({ type: 'yd', keyword: 'paracetamol', page: 2, rows: 10 });
    }
    const p: Record<string, unknown> = { type: 'qb', page: 1, rows: 20 };
    expect(validateCombinationRead(SYS[0], p)).toBeNull();
    expect(p).toEqual({ type: 'qb', page: 1, rows: 20 });
  });

  it('type thiếu/lạ/lệch dạng chặn thay vì lặng lẽ thành qb', () => {
    for (const action of SYS) {
      for (const bad of [
        {},
        { type: '' },
        { type: 'xx' },
        { type: '101' },
        { type: ['yd'] },
        { type: true },
        { type: { v: 'yd' } },
        { type: 'yd', TYPE: 'wd' },
      ]) {
        expect(validateCombinationRead(action, { ...bad })).not.toBeNull();
      }
    }
    // Khóa khác hoa/thường cùng giá trị như P/ExtraToken gốc: nhận.
    const p: Record<string, unknown> = { TYPE: 'wd' };
    expect(validateCombinationRead(SYS[0], p)).toBeNull();
    expect(p).toEqual({ type: 'wd' });
  });

  it('keyword lệch dạng/quá dài/xung đột chặn; keyWord/key alias gốc nhận', () => {
    for (const bad of [
      { type: 'qb', keyword: ['a'] },
      { type: 'qb', keyword: { a: 1 } },
      { type: 'qb', keyword: true },
      { type: 'qb', keyword: 123 },
      { type: 'qb', keyword: 'x'.repeat(201) },
      { type: 'qb', keyword: 'a', key: 'b' },
    ]) {
      expect(validateCombinationRead(SYS[0], { ...bad })).not.toBeNull();
    }
    const p: Record<string, unknown> = { type: 'qb', keyWord: ' thuoc ' };
    expect(validateCombinationRead(SYS[0], p)).toBeNull();
    expect(p).toEqual({ type: 'qb', keyword: 'thuoc' });
  });

  it('page/rows rác chặn thay vì ép thầm 1/15; field lạ bị bỏ', () => {
    for (const bad of [
      { type: 'qb', page: 0 },
      { type: 'qb', page: 'x' },
      { type: 'qb', page: 1.5 },
      { type: 'qb', rows: 0 },
      { type: 'qb', rows: 501 },
      { type: 'qb', rows: ['10'] },
    ]) {
      expect(validateCombinationRead(SYS[0], { ...bad })).not.toBeNull();
    }
    const p: Record<string, unknown> = { type: 'qb', junk: 'x', entity: { a: 1 } };
    expect(validateCombinationRead(SYS[0], p)).toBeNull();
    expect(p).toEqual({ type: 'qb' });
  });
});

describe('dot-2492 combination catalog comparison read validator', () => {
  it('type đúng 101/102/201/301 (số nguyên hóa chuỗi như P gốc)', () => {
    for (const t of ['101', '102', '201', '301', 101]) {
      const p: Record<string, unknown> = { type: t, page: '1', rows: '16' };
      expect(validateCombinationRead('Combination_GetMldzxxList', p)).toBeNull();
      expect(p.type).toBe(String(t));
    }
  });

  it('type thiếu/qb/lạ chặn thay vì SQL rỗng', () => {
    for (const bad of [{}, { type: 'qb' }, { type: '103' }, { type: '' }, { type: ['101'] }]) {
      expect(
        validateCombinationRead('Combination_GetMldzxxList', { ...bad }),
      ).not.toBeNull();
    }
  });
});

describe('dot-2492 combination BHYT grid read validator', () => {
  it('payload UI hợp lệ qua, py rỗng giữ nguyên như gốc', () => {
    for (const action of YB) {
      const p: Record<string, unknown> = {
        gjybdm: ' 123 ',
        pzwh: 'VN-1',
        ypmc: 'Cong ty',
        py: '',
        dataSource: '2',
      };
      expect(validateCombinationRead(action, p)).toBeNull();
      expect(p).toEqual({
        gjybdm: '123',
        pzwh: 'VN-1',
        ypmc: 'Cong ty',
        py: '',
        dataSource: '2',
      });
    }
    const p: Record<string, unknown> = { dataSource: 1 };
    expect(validateCombinationRead(YB[0], p)).toBeNull();
    expect(p).toEqual({ dataSource: '1' });
  });

  it('dataSource thiếu/lạ chặn thay vì sql rỗng', () => {
    for (const action of YB) {
      for (const bad of [
        {},
        { dataSource: '' },
        { dataSource: '3' },
        { dataSource: 'x' },
        { dataSource: ['1'] },
        { dataSource: true },
        { dataSource: '1', DATASOURCE: '2' },
      ]) {
        expect(validateCombinationRead(action, { ...bad })).not.toBeNull();
      }
    }
  });

  it('lọc BHYT lệch dạng/quá dài/xung đột chặn; field lạ bị bỏ', () => {
    for (const bad of [
      { dataSource: '1', gjybdm: ['1'] },
      { dataSource: '1', pzwh: { a: 1 } },
      { dataSource: '1', ypmc: false },
      { dataSource: '1', py: 9 },
      { dataSource: '1', gjybdm: 'x'.repeat(201) },
      { dataSource: '1', gjybdm: 'a', GJYBDM: 'b' },
    ]) {
      expect(validateCombinationRead(YB[0], { ...bad })).not.toBeNull();
    }
    const p: Record<string, unknown> = { dataSource: '1', type: 'qb', page: 9 };
    expect(validateCombinationRead(YB[0], p)).toBeNull();
    expect(p).toEqual({ dataSource: '1' });
  });

  it('action ngoài họ Combination không đụng payload', () => {
    const p: Record<string, unknown> = { type: 'xx' };
    expect(validateCombinationRead('Combination_SaveYpYb', p)).toBeNull();
    expect(p).toEqual({ type: 'xx' });
  });
});
