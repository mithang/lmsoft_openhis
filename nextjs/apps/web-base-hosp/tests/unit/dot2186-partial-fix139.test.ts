import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterGroups,
  groupSummaries,
  paginateRows,
  summarizeGroups,
  type DictionaryGroup,
} from '@/lib/sys-dictionary';
import { sysDictionaryPageState } from '@/lib/sys-dictionary-page';

/**
 * dot-2186 partial-fix139 (verify179) — SysDictionary web-base-hosp
 * fail-closed theo spec BFF thật của chính portal này:
 * route /api/tu-dien `{ok:true,data,total,count,page,pageSize,
 * totalPages,typeCount,itemCount}` (+found/type khi có type),
 * page 1..100000/pageSize 1..100; paginateRows total=rows.length,
 * data=slice(start,start+pageSize), count=data.length,
 * totalPages=max(1,ceil(total/pageSize)); dòng loại
 * groupSummaries {type trim khác rỗng, itemCount safe-integer>=0},
 * dòng mục SysItemDetailSchema name/code/zt reqStr
 * (dot-2229 field-level; trước name/code/zt lỏng null|số|bool).
 * Trước (dot-2107): lọc lặng dòng rác + Math.max/lùi total +
 * suy lại totalPages + ẩn typeCount/itemCount hỏng.
 * Payload đúng spec dựng bằng chính paginateRows/groupSummaries/
 * summarizeGroups của BFF rồi mutate từng invariant.
 */
const GROUPS: DictionaryGroup[] = Array.from({ length: 20 }, (_, i) => ({
  type: `TYPE_${String(i).padStart(2, '0')}`,
  items: Array.from({ length: i % 3 }, (_, j) => ({
    name: `Mục ${i}-${j}`,
    code: `${i}${j}`,
    zt: '1',
  })),
}));
const TOTALS = summarizeGroups(GROUPS); // typeCount 20, itemCount 19

const groupPayload = (page: number, pageSize = 15, groups: DictionaryGroup[] = GROUPS) => ({
  ok: true,
  ...paginateRows(groupSummaries(filterGroups(groups, '')), page, pageSize),
  page,
  pageSize,
  ...TOTALS,
  source: { endpoint: 'GetItemDetailsList' },
});

const ITEMS = [
  { name: 'Bình thường', code: '000001', zt: '1' },
  { name: 'Thấp', code: '000002', zt: '1' },
  { name: 'Cao', code: '000003', zt: '1' },
];
const itemPayload = (page: number, pageSize = 15, items: unknown[] = ITEMS) => ({
  ok: true,
  found: true,
  type: 'XT_YP_TSSX',
  ...paginateRows(items, page, pageSize),
  page,
  pageSize,
  ...TOTALS,
  source: { endpoint: 'GetItemDetailsList' },
});

describe('sysDictionaryPageState — payload đúng spec giữ nguyên', () => {
  it('trang đầy / trang cuối lẻ khớp output paginateRows thật (mức loại)', () => {
    expect(sysDictionaryPageState(groupPayload(1), 1, 15, null)).toMatchObject({
      total: 20,
      count: 15,
      totalPages: 2,
      typeCount: 20,
      itemCount: 19,
    });
    const last = sysDictionaryPageState(groupPayload(2), 2, 15, null);
    expect(last?.rows).toHaveLength(5);
    expect(last?.rows[0]).toEqual({ type: 'TYPE_15', itemCount: 0 });
  });

  it('mức mục: name/code/zt chuỗi reqStr giữ nguyên (dot-2229)', () => {
    const st = sysDictionaryPageState(itemPayload(1), 1, 15, 'XT_YP_TSSX');
    expect(st).toMatchObject({ total: 3, count: 3, totalPages: 1 });
    expect(st?.rows).toEqual(ITEMS);
  });

  it('rỗng thật []/0/0/1 hợp lệ cả 2 mức; type không tồn tại found:false', () => {
    const emptyGroups = {
      ok: true,
      ...paginateRows([], 1, 15),
      page: 1,
      pageSize: 15,
      typeCount: 0,
      itemCount: 0,
    };
    expect(sysDictionaryPageState(emptyGroups, 1, 15, null)).toEqual({
      rows: [],
      total: 0,
      count: 0,
      totalPages: 1,
      typeCount: 0,
      itemCount: 0,
    });
    // Lọc keyword không khớp: total 0 nhưng toàn từ điển vẫn có dữ liệu.
    expect(
      sysDictionaryPageState({ ...emptyGroups, ...TOTALS }, 1, 15, null),
    ).toMatchObject({ total: 0, typeCount: 20 });
    const notFound = {
      ok: true,
      found: false,
      type: 'KhongCo',
      ...paginateRows([], 1, 15),
      page: 1,
      pageSize: 15,
      ...TOTALS,
    };
    expect(sysDictionaryPageState(notFound, 1, 15, 'KhongCo')).toMatchObject({ total: 0 });
    // Loại tồn tại nhưng 0 mục.
    expect(
      sysDictionaryPageState(itemPayload(1, 15, []), 1, 15, 'XT_YP_TSSX'),
    ).toMatchObject({ total: 0, count: 0, totalPages: 1 });
  });

  it('trang vượt cuối data=[]/count=0/total>0 hợp lệ cả 2 mức', () => {
    expect(sysDictionaryPageState(groupPayload(99), 99, 15, null)).toMatchObject({
      rows: [],
      total: 20,
      count: 0,
      totalPages: 2,
    });
    expect(sysDictionaryPageState(itemPayload(3, 2), 3, 2, 'XT_YP_TSSX')).toMatchObject({
      rows: [],
      total: 3,
      count: 0,
      totalPages: 2,
    });
  });
});

describe('sysDictionaryPageState — lệch spec fail-closed (null), không lọc/lùi', () => {
  it('dòng loại rác không bị lọc lặng (null/vô hướng/mảng/type sai/itemCount sai)', () => {
    const base = groupPayload(1);
    for (const bad of [
      null,
      'TYPE_00',
      1,
      ['TYPE_00'],
      true,
      { type: { x: 1 }, itemCount: 1 },
      { type: '  ', itemCount: 1 },
      { type: 'TYPE_X' },
      { type: 'TYPE_X', itemCount: -1 },
      { type: 'TYPE_X', itemCount: 1.5 },
      { type: 'TYPE_X', itemCount: '3' },
      { type: 'TYPE_X', itemCount: Number.POSITIVE_INFINITY },
    ]) {
      const data = [...base.data.slice(0, 14), bad];
      expect(sysDictionaryPageState({ ...base, data }, 1, 15, null)).toBeNull();
    }
  });

  it('dòng mục rác/sai kiểu field không bị lọc lặng', () => {
    for (const bad of [
      null,
      'Mục',
      ['Mục'],
      { name: { x: 1 }, code: '1', zt: '1' },
      { name: true, code: '1', zt: '1' },
      { name: 'Mục', code: true, zt: '1' },
      { name: 'Mục', code: ['1'], zt: '1' },
      { name: 'Mục', code: Number.NaN, zt: '1' },
      { name: 'Mục', code: '1', zt: { x: 1 } },
      { name: 'Mục', code: '1', zt: Number.POSITIVE_INFINITY },
      // dot-2229: hình dạng lỏng cũ (null/số/bool/thiếu/trắng) fail.
      { name: null, code: 2, zt: 1 },
      { name: 'Cao', code: null, zt: true },
      { name: '  ', code: '1', zt: '1' },
      { name: 'Mục', code: '1' },
    ]) {
      const payload = itemPayload(1, 15, [ITEMS[0], bad]);
      expect(sysDictionaryPageState(payload, 1, 15, 'XT_YP_TSSX')).toBeNull();
    }
  });

  it('total/count/totalPages/typeCount/itemCount hỏng không lùi/ẩn', () => {
    const base = groupPayload(1);
    for (const bad of [undefined, null, '20', -1, 20.5, Number.NaN, Number.POSITIVE_INFINITY, 1e21]) {
      expect(sysDictionaryPageState({ ...base, total: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...base, count: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...base, totalPages: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...base, typeCount: bad }, 1, 15, null)).toBeNull();
      expect(sysDictionaryPageState({ ...base, itemCount: bad }, 1, 15, null)).toBeNull();
    }
  });

  it('count/totalPages/page/pageSize echo lệch -> null (không suy lại)', () => {
    const base = groupPayload(1);
    expect(sysDictionaryPageState({ ...base, count: 14 }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, count: 99 }, 1, 15, null)).toBeNull();
    // dot-2107 từng suy lại totalPages từ total, nuốt 999.
    expect(sysDictionaryPageState({ ...base, totalPages: 999 }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, totalPages: 1 }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, page: 2 }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, pageSize: 10 }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState(base, 2, 15, null)).toBeNull();
  });

  it('data.length không khớp slice(total,page,pageSize) -> null', () => {
    // total nhỏ hơn số dòng trả (trước Math.max nâng total giả).
    const rows3 = groupSummaries(GROUPS.slice(0, 3));
    expect(
      sysDictionaryPageState(
        { ok: true, data: rows3, total: 2, count: 3, totalPages: 1, page: 1, pageSize: 15, ...TOTALS },
        1,
        15,
        null,
      ),
    ).toBeNull();
    // Trang chưa cuối mà thiếu dòng (total phồng).
    expect(
      sysDictionaryPageState(
        { ok: true, data: rows3, total: 20, count: 3, totalPages: 2, page: 1, pageSize: 15, ...TOTALS },
        1,
        15,
        null,
      ),
    ).toBeNull();
    // Vượt pageSize.
    const rows16 = groupSummaries(GROUPS.slice(0, 16));
    expect(
      sysDictionaryPageState(
        { ok: true, data: rows16, total: 20, count: 16, totalPages: 2, page: 1, pageSize: 15, ...TOTALS },
        1,
        15,
        null,
      ),
    ).toBeNull();
    // Rỗng giả khi total còn dòng ở trang này.
    expect(
      sysDictionaryPageState(
        { ok: true, data: [], total: 5, count: 0, totalPages: 1, page: 1, pageSize: 15, ...TOTALS },
        1,
        15,
        null,
      ),
    ).toBeNull();
  });

  it('invariant tổng toàn từ điển lệch -> null', () => {
    const base = groupPayload(1);
    // total lọc vượt typeCount toàn bộ.
    expect(sysDictionaryPageState({ ...base, typeCount: 19 }, 1, 15, null)).toBeNull();
    // Tổng itemCount trang 1 (=15) vượt itemCount toàn bộ.
    expect(sysDictionaryPageState({ ...base, itemCount: 14 }, 1, 15, null)).toBeNull();
    // Mức mục: total vượt itemCount / found mà typeCount=0.
    expect(
      sysDictionaryPageState({ ...itemPayload(1), itemCount: 2 }, 1, 15, 'XT_YP_TSSX'),
    ).toBeNull();
    expect(
      sysDictionaryPageState({ ...itemPayload(1), typeCount: 0 }, 1, 15, 'XT_YP_TSSX'),
    ).toBeNull();
  });

  it('found/type echo lệch mức mục -> null', () => {
    const base = itemPayload(1);
    expect(sysDictionaryPageState({ ...base, found: 'true' }, 1, 15, 'XT_YP_TSSX')).toBeNull();
    expect(sysDictionaryPageState({ ...base, found: false }, 1, 15, 'XT_YP_TSSX')).toBeNull();
    expect(sysDictionaryPageState({ ...base, type: 'LoaiKhac' }, 1, 15, 'XT_YP_TSSX')).toBeNull();
    const { found: _found, ...noFound } = base;
    void _found; // dot-2559: omit found co chu dich
    expect(sysDictionaryPageState(noFound, 1, 15, 'XT_YP_TSSX')).toBeNull();
  });

  it('envelope/page/pageSize/selectedType sai -> null', () => {
    const base = groupPayload(1);
    expect(sysDictionaryPageState({ ...base, ok: false }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, ok: 'true' }, 1, 15, null)).toBeNull();
    expect(sysDictionaryPageState({ ...base, data: {} }, 1, 15, null)).toBeNull();
    for (const bad of [null, undefined, 'x', 1, []]) {
      expect(sysDictionaryPageState(bad, 1, 15, null)).toBeNull();
    }
    // DictionaryQuerySchema: page 1..100000, pageSize 1..100 nguyên.
    expect(sysDictionaryPageState(base, 0, 15, null)).toBeNull();
    expect(sysDictionaryPageState(base, 100001, 15, null)).toBeNull();
    expect(sysDictionaryPageState(base, 1.5, 15, null)).toBeNull();
    expect(sysDictionaryPageState(base, 1, 0, null)).toBeNull();
    expect(sysDictionaryPageState(base, 1, 101, null)).toBeNull();
    expect(sysDictionaryPageState(base, 1, 15, '')).toBeNull();
  });
});

describe('SysDictionary wire fail-closed', () => {
  const src = readFileSync(join(process.cwd(), 'src/components/SysDictionary.tsx'), 'utf8');
  it('dùng sysDictionaryPageState(json,p,PAGE_SIZE,type), hết lọc lặng/lùi total', () => {
    expect(src).toContain('sysDictionaryPageState(json, p, PAGE_SIZE, type)');
    expect(src).toContain('Dữ liệu từ điển trả về không đúng định dạng');
    expect(src).not.toContain('data.filter');
    expect(src).not.toContain('Math.max(validTotal');
    expect(src).not.toContain('sysDictionaryCount');
    expect(src).not.toContain('export function sysDictionaryPageState');
  });
});
