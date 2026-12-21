import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pagedGridState } from '@/components/HerpSystemViews';
import { HerpPagedSchema } from '@/lib/herp-api';

/**
 * dot-2212 partial-fix165 (verify205): residual verify200 —
 * HerpSystemViews.pagedGridState còn safeCount/Math.max fallback
 * counts (không tới được từ BFF strict sau dot-2207, cụm riêng).
 * Spec đối chiếu trực tiếp:
 * - BFF herp-api HerpPagedSchema (dot-2207): rows mảng dòng
 *   object strict; total/records safe-int >=0 bắt buộc, page
 *   safe-int >=1; records >= rows.length; records=0 <=> total=0.
 * - .NET DefaultController GetSysLogGridJson/GetSysRoleGridJson:
 *   page ép >=1, records = count(1), rows = offset/fetch (trang
 *   vượt cuối rows [] mà records>0), total = ceil(records/rows)
 *   (=0 đúng khi records=0). HerpController Paged/PagedList +
 *   Pagination.total cùng invariant.
 * Client nay fail-closed: counts lệch invariant -> null để
 * PagedGrid ném lỗi tường minh (ErrorState sẵn có), bỏ ép chuỗi
 * số, bỏ lùi page về trang yêu cầu, bỏ Math.max nâng
 * total/records. Rỗng thật, trang vượt cuối, field nullable
 * trong dòng giữ nguyên.
 */
describe('dot-2212 web-herp pagedGridState fail-closed counts', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const readRepo = (rel: string) =>
    readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

  it('rỗng thật + trang thường + nullable giữ nguyên', () => {
    expect(pagedGridState({ rows: [], total: 0, page: 1, records: 0 }, 1)).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    const rows = [{ Account: 'a', NickName: null, Date: null }, { Account: 'b' }];
    expect(pagedGridState({ rows, total: 2, page: 1, records: 21 }, 1)).toEqual({
      rows,
      total: 2,
      page: 1,
      records: 21,
    });
  });

  it('trang vượt cuối: rows [] + total>=1 + page>total + records>0 giữ nguyên', () => {
    expect(pagedGridState({ rows: [], total: 2, page: 5, records: 21 }, 5)).toEqual({
      rows: [],
      total: 2,
      page: 5,
      records: 21,
    });
  });

  it('counts thiếu/null/chuỗi/lẻ/âm/Infinity/1e21/bool/object -> null, không fallback', () => {
    const good = { rows: [{ a: 1 }], total: 1, page: 1, records: 1 };
    for (const key of ['total', 'page', 'records'] as const) {
      for (const bad of [undefined, null, '1', ' 1 ', 1.5, -1, Number.POSITIVE_INFINITY, Number.NaN, 1e21, true, {}, []]) {
        expect(pagedGridState({ ...good, [key]: bad }, 3), `${key}=${String(bad)}`).toBeNull();
      }
      const missing = { ...good } as Record<string, unknown>;
      delete missing[key];
      expect(pagedGridState(missing, 3), `missing ${key}`).toBeNull();
    }
    // page=0 lệch spec page>=1, không lùi về trang yêu cầu.
    expect(pagedGridState({ ...good, page: 0 }, 3)).toBeNull();
  });

  it('invariant chéo: records<rows.length, records=0 xor total=0 -> null, không Math.max nâng', () => {
    // records nhỏ hơn số dòng thật.
    expect(pagedGridState({ rows: [{ a: 1 }, { a: 2 }], total: 1, page: 1, records: 1 }, 1)).toBeNull();
    // total=0 cạnh records>0 (kể cả có dòng thật).
    expect(pagedGridState({ rows: [{ a: 1 }], total: 0, page: 1, records: 1 }, 1)).toBeNull();
    expect(pagedGridState({ rows: [], total: 0, page: 1, records: 5 }, 1)).toBeNull();
    // records=0 cạnh total>0.
    expect(pagedGridState({ rows: [], total: 1, page: 1, records: 0 }, 1)).toBeNull();
    // rows có dòng mà records=0/total=0.
    expect(pagedGridState({ rows: [{ a: 1 }], total: 0, page: 1, records: 0 }, 1)).toBeNull();
  });

  it('khớp HerpPagedSchema BFF trên cùng payload (spec một nguồn)', () => {
    const cases: unknown[] = [
      { rows: [], total: 0, page: 1, records: 0 },
      { rows: [], total: 2, page: 5, records: 21 },
      { rows: [{ a: null }], total: 1, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 0, page: 1, records: 1 },
      { rows: [], total: 1, page: 1, records: 0 },
      { rows: [{ a: 1 }, { a: 2 }], total: 1, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: '1', page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: 0, records: 1 },
      { rows: [null], total: 1, page: 1, records: 1 },
    ];
    for (const c of cases) {
      expect(pagedGridState(c, 1) !== null, JSON.stringify(c)).toBe(
        HerpPagedSchema.safeParse(c).success,
      );
    }
  });

  it('spec .NET: log/role page>=1, records=count, total=ceil; Paged/Pagination cùng invariant', () => {
    const cs = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/DefaultController.cs');
    expect(cs.match(/var page = req\.page\.HasValue && req\.page\.Value > 0 \? req\.page\.Value : 1;/g)).toHaveLength(2);
    expect(cs.match(/total = \(int\)Math\.Ceiling\(records \/ \(double\)rows\),/g)).toHaveLength(2);
    const herp = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs');
    expect(herp).toContain('pagination.records = all.Count;');
    const pagination = readRepo('Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/Pagination.cs');
    expect(pagination).toContain('if (records > 0)');
  });

  it('không còn safeCount/fallback counts trong helper; caller lỗi tường minh', () => {
    const view = read('src/components/HerpSystemViews.tsx');
    expect(view).not.toContain('const safeCount');
    expect(view).not.toContain('const fallbackPage');
    expect(view).toContain('const st = pagedGridState(d, page);');
    expect(view).toContain("if (!st) throw new Error('Dữ liệu trả về không đúng định dạng');");
  });
});
