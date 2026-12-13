import { describe, expect, it } from 'vitest';
import {
  RECENT_LOOKUPS_KEY,
  addRecentLookup,
  clearRecentLookups,
  loadRecentLookups,
  maskLookupCode,
  nameFromRows,
  parseRecentLookups,
  recordRecentLookup,
  type RecentLookup,
  type StorageLike,
} from '@/lib/recent-lookups';

/** Fake localStorage cho môi trường node (vitest). */
function fakeStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
    removeItem: (k: string) => {
      delete data[k];
    },
  };
}

const entry = (code: string, name: string | null = 'A Binh', at = '2026-12-12T03:00:00.000Z'): RecentLookup => ({
  code,
  name,
  at,
});

describe('recent-lookups — parse/tải', () => {
  it('chuỗi rỗng / null -> []', () => {
    expect(parseRecentLookups(null)).toEqual([]);
    expect(parseRecentLookups('')).toEqual([]);
  });

  it('JSON hỏng -> [] (không throw)', () => {
    expect(parseRecentLookups('{khong-phai-json')).toEqual([]);
    expect(parseRecentLookups('{"code": 1}')).toEqual([]);
  });

  it('lọc entry hỏng, giữ entry đúng, cắt tối đa 10', () => {
    const raw = JSON.stringify([
      entry('2410120860003'),
      { code: '', name: null, at: '2026-12-12T03:00:00.000Z' },
      { code: '10000', name: 'A Binh', at: 'khong-phai-ngay' },
      { code: '10001', name: null, at: '2026-12-12T03:01:00.000Z' },
      ...Array.from({ length: 12 }, (_, i) => entry(`9${i}`)),
    ]);
    const out = parseRecentLookups(raw);
    expect(out).toHaveLength(10);
    expect(out[0].code).toBe('2410120860003');
    expect(out[1].code).toBe('10001');
  });

  it('entry cũ không có field/ywlx vẫn hợp lệ (tương thích ngược)', () => {
    expect(parseRecentLookups(JSON.stringify([entry('10000')]))).toEqual([entry('10000')]);
  });

  it('entry có field/ywlx hợp lệ được giữ; field/ywlx sai thì lọc bỏ', () => {
    const raw = JSON.stringify([
      { code: '10000', name: 'A Binh', at: '2026-12-12T03:00:00.000Z', field: 'kh', ywlx: '1' },
      { code: '10001', name: null, at: '2026-12-12T03:01:00.000Z', field: 'mzh', ywlx: '2' },
      { code: '10002', name: null, at: '2026-12-12T03:02:00.000Z', field: 'sqdh', ywlx: '1' },
      { code: '10003', name: null, at: '2026-12-12T03:03:00.000Z', field: 'kh', ywlx: '3' },
    ]);
    const out = parseRecentLookups(raw);
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual({ code: '10000', name: 'A Binh', at: '2026-12-12T03:00:00.000Z', field: 'kh', ywlx: '1' });
    expect(out[1]).toEqual({ code: '10001', name: null, at: '2026-12-12T03:01:00.000Z', field: 'mzh', ywlx: '2' });
  });

  it('loadRecentLookups đọc đúng key localStorage', () => {
    const s = fakeStorage({ [RECENT_LOOKUPS_KEY]: JSON.stringify([entry('10000')]) });
    expect(loadRecentLookups(s)).toEqual([entry('10000')]);
    expect(loadRecentLookups(fakeStorage())).toEqual([]);
  });
});

describe('recent-lookups — thêm/dedupe/giới hạn 10', () => {
  it('thêm mới lên đầu, giữ thứ tự cũ', () => {
    const out = addRecentLookup([entry('10000', null, '2026-12-12T02:00:00.000Z')], entry('2410120860003'));
    expect(out.map((e) => e.code)).toEqual(['2410120860003', '10000']);
  });

  it('tra lại cùng mã -> 1 dòng, lên đầu, cập nhật tên + giờ mới', () => {
    const list = [entry('10000', 'Ten Cu', '2026-12-12T02:00:00.000Z'), entry('2410120860003')];
    const out = addRecentLookup(list, entry('10000', 'Ten Moi', '2026-12-12T03:00:00.000Z'));
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual(entry('10000', 'Ten Moi', '2026-12-12T03:00:00.000Z'));
    expect(out[1].code).toBe('2410120860003');
  });

  it('ghi field/ywlx của LisReportSearch, tra lại cùng mã thì cập nhật field mới', () => {
    const first = addRecentLookup([], { code: '10000', name: null, at: '2026-12-12T03:00:00.000Z', field: 'mzh', ywlx: '1' });
    expect(first[0]).toEqual({ code: '10000', name: null, at: '2026-12-12T03:00:00.000Z', field: 'mzh', ywlx: '1' });
    const second = addRecentLookup(first, { code: '10000', name: null, at: '2026-12-12T03:01:00.000Z', field: 'kh', ywlx: '2' });
    expect(second).toHaveLength(1);
    expect(second[0]).toEqual({ code: '10000', name: null, at: '2026-12-12T03:01:00.000Z', field: 'kh', ywlx: '2' });
  });

  it('entry không có field thì không bịa field khi ghi', () => {
    const out = addRecentLookup([], entry('10000'));
    expect(out[0]).toEqual(entry('10000'));
    expect('field' in out[0]).toBe(false);
  });

  it('thêm dòng thứ 11 -> dòng cũ nhất rớt', () => {
    const list = Array.from({ length: 10 }, (_, i) => entry(`ma-${i}`));
    const out = addRecentLookup(list, entry('ma-moi'));
    expect(out).toHaveLength(10);
    expect(out[0].code).toBe('ma-moi');
    expect(out.map((e) => e.code)).not.toContain('ma-9');
  });

  it('mã rỗng / chỉ khoảng trắng -> không thêm', () => {
    expect(addRecentLookup([], entry('   '))).toEqual([]);
  });

  it('recordRecentLookup ghi xuống storage và trả danh sách mới', () => {
    const s = fakeStorage();
    const out = recordRecentLookup(entry('10000'), s);
    expect(out).toEqual([entry('10000')]);
    expect(JSON.parse(s.data[RECENT_LOOKUPS_KEY] ?? '[]')).toEqual([entry('10000')]);
    expect(loadRecentLookups(s)).toEqual([entry('10000')]);
  });
});

describe('recent-lookups — xóa', () => {
  it('clearRecentLookups xóa key, load lại -> []', () => {
    const s = fakeStorage({ [RECENT_LOOKUPS_KEY]: JSON.stringify([entry('10000')]) });
    clearRecentLookups(s);
    expect(s.data[RECENT_LOOKUPS_KEY]).toBeUndefined();
    expect(loadRecentLookups(s)).toEqual([]);
  });
});

describe('recent-lookups — che mã', () => {
  it('mã dài: chỉ hiện 4 ký tự cuối', () => {
    expect(maskLookupCode('2410120860003')).toBe('•••••••••0003');
    expect(maskLookupCode('10000')).toBe('•0000');
  });

  it('mã ngắn (<=4 ký tự): che toàn bộ trừ ký tự cuối', () => {
    expect(maskLookupCode('100')).toBe('••0');
    expect(maskLookupCode('1')).toBe('1');
    expect(maskLookupCode('')).toBe('');
  });
});

describe('recent-lookups — lấy tên từ dòng kết quả', () => {
  it('ưu tiên brxm rồi xm, không phân biệt hoa/thường', () => {
    expect(nameFromRows([{ brxm: 'A Binh', xm: 'Khac' }])).toBe('A Binh');
    expect(nameFromRows([{ XM: 'A Binh' }])).toBe('A Binh');
    expect(nameFromRows([{ kh: '10000' }, { xm: 'A Binh' }])).toBe('A Binh');
  });

  it('không có tên thật -> null, không bịa tên', () => {
    expect(nameFromRows([{ kh: '10000', mzh: '2410120860003' }])).toBeNull();
    expect(nameFromRows([{ xm: '   ' }])).toBeNull();
    expect(nameFromRows([])).toBeNull();
  });
});
