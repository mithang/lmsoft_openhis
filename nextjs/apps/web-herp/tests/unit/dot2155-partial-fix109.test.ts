import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpConfigRows, pagedGridState } from '@/components/HerpSystemViews';

/**
 * dot-2155 partial-fix109 (verify149): HerpSystemViews còn 2 chỗ
 * nuốt payload lạ thành rỗng/thiếu giả ngoài web-pds, cùng mẫu
 * dot-2147 (YyQueryView) / dot-2150..2153:
 * - config: `setRows(Array.isArray(data) ? (data as Row[]) : [])`
 *   — data không phải mảng thành "Không có dòng cấu hình nào"
 *   đếm 0 giả, dòng rác cast trần (pick trên null crash render).
 * - paged log/role: pagedGridState data/rows lệch shape thành
 *   rows [] + records 0 giả, dòng rác bị filter bỏ đếm thiếu.
 * Spec đối chiếu trực tiếp: .NET Herp.API DefaultController
 * SysConfigList trả resp.data = q...Take(100).ToList() (List
 * entity, [] rỗng thật); GetSysLogGridJson/GetSysRoleGridJson
 * trả {rows: list ?? new List<...>(), records, page, total}.
 * BFF /api/he-thong action=config qua getHerpSysConfigList kind
 * 'rows' (HerpRowsSchema=pagedRows), action=log|role qua kind
 * 'paged' (HerpPagedSchema; log thêm sanitizeHerpSysLogGrid) nên
 * ok:true luôn kèm đúng shape trên. Client nay fail-closed hiện
 * lỗi khi lệch shape; []/rows [] thật và fallback
 * total/page/records dot-2108 giữ nguyên, không strict thêm field
 * trong dòng.
 */
describe('dot-2155 web-herp HerpSystemViews config/paged fail-closed', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const readRepo = (rel: string) =>
    readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');

  it('herpConfigRows: [] thật + dòng object giữ nguyên', () => {
    expect(herpConfigRows([])).toEqual([]);
    const rows = [{ Code: 'A', Value: '1' }, { Code: 'B', Value: null }];
    expect(herpConfigRows(rows)).toEqual(rows);
  });

  it('herpConfigRows: data không phải mảng / dòng rác -> null', () => {
    for (const bad of [null, undefined, {}, { rows: [] }, 'x', 5, true]) {
      expect(herpConfigRows(bad), String(bad)).toBeNull();
    }
    for (const bad of [[null], [5], ['x'], [[]], [true], [{ Code: 'A' }, null]]) {
      expect(herpConfigRows(bad)).toBeNull();
    }
  });

  it('pagedGridState: rows [] thật + dòng object giữ nguyên', () => {
    expect(pagedGridState({ rows: [], total: 0, page: 1, records: 0 }, 1)).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    expect(
      pagedGridState({ rows: [{ Account: 'a' }], total: 2, page: 1, records: 21 }, 1),
    ).toMatchObject({ total: 2, page: 1, records: 21 });
  });

  it('pagedGridState: data/rows lệch shape / dòng rác -> null', () => {
    for (const bad of [null, undefined, [], 'x', 5, true]) {
      expect(pagedGridState(bad, 1), String(bad)).toBeNull();
    }
    for (const bad of [
      {},
      { rows: null },
      { rows: {} },
      { rows: 'x' },
      { rows: [null], total: 1, page: 1, records: 1 },
      { rows: [{ a: 1 }, 5], total: 1, page: 1, records: 2 },
      { rows: [[]], total: 1, page: 1, records: 1 },
    ]) {
      expect(pagedGridState(bad, 1)).toBeNull();
    }
  });

  it('pagedGridState: fallback total/page/records dot-2108 giữ nguyên', () => {
    expect(pagedGridState({ rows: [{ a: 1 }, { a: 2 }], total: 0, page: '2', records: '9' }, 1))
      .toMatchObject({ total: 1, page: 2, records: 9 });
    for (const bad of [1e21, 2.5, -1, 'x', {}]) {
      expect(pagedGridState({ rows: [{ a: 1 }], total: bad, page: bad, records: bad }, 1))
        .toMatchObject({ total: 1, page: 1, records: 1 });
    }
  });

  it('spec BFF: he-thong config rows / log+role paged, ok:true kèm data', () => {
    const route = read('src/app/api/he-thong/route.ts');
    expect(route).toContain("if (action === 'config') data = await getHerpSysConfigList(keyword, ctx);");
    expect(route).toContain('sanitizeHerpSysLogGrid(await getHerpSysLogGrid(keyword, page, rows, ctx))');
    expect(route).toContain("else if (action === 'role') data = await getHerpSysRoleGrid(keyword, page, rows, ctx);");
    expect(route).toContain('{ ok: true, data, count: herpResultCount(data) }');
    const api = read('src/lib/herp-api.ts');
    expect(api).toContain("callHerpPath('/api/Default/SysConfigList', { keyword }, ctx, 'rows')");
    expect(api).toContain('export const HerpRowsSchema = pagedRows;');
    expect(api).toContain("'/api/Default/GetSysLogGridJson'");
    expect(api).toContain("callHerpPath('/api/Default/GetSysRoleGridJson', { keyword, page, rows }, ctx, 'paged')");
  });

  it('spec .NET: SysConfigList List, log/role rows List + records/page/total', () => {
    const cs = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/DefaultController.cs',
    );
    expect(cs).toContain('resp.data = q.OrderBy(c => c.px).OrderBy(c => c.Code).Take(100).ToList();');
    expect(cs).toContain('rows = list ?? new List<SysLogRow>(),');
    expect(cs).toContain('rows = list ?? new List<SysRoleRow>(),');
  });

  it('caller fail-closed hiện lỗi, không còn set trần / nuốt rỗng giả', () => {
    const view = read('src/components/HerpSystemViews.tsx');
    expect(view).not.toContain('setRows(Array.isArray(data) ? (data as Row[]) : []);');
    expect(view).toContain('const configRows = herpConfigRows(data);');
    expect(view).toContain('setRows(configRows);');
    expect(view).toContain('const st = pagedGridState(d, page);');
    expect(view).toContain('setData(st);');
    expect(view.match(/throw new Error\('Dữ liệu trả về không đúng định dạng'\);/g))
      .toHaveLength(2);
  });
});
