import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parityListState } from '@/components/ParityPanel';
import { asArray, normalizeGrid } from '@/lib/pds-parity';

/**
 * dot-2180 (partial-fix133, verify173): web-pds normalizeGrid/asArray
 * (lib, dot-2112) + parityListState (ParityPanel, dot-2107 — caller
 * thật của mọi listEndpoint/detail) bỏ lọc lặng/fallback/Math.max,
 * fail-closed theo ParityPaging.PageResult/Pagination.cs và mảng
 * trần IList<VO>; BFF /api/pds/parity trả {ok:true,data} nguyên văn.
 * Rỗng thật/trang vượt cuối giữ; lỗi hiện qua error/detailError sẵn có.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-2180 web-pds grid fail-closed (partial-fix133)', () => {
  it('spec .NET/BFF: PageResult {rows,total,page,records}, ok:true nguyên văn', () => {
    const dtos = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/ParityDtos.cs');
    expect(dtos).toContain('return new { rows, total = p.total, page = p.page, records = p.records };');
    expect(dtos).toContain('page = req.page ?? 1');
    const pagination = readRepo('Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Interface/Pagination.cs');
    expect(pagination).toContain('public int? records { get; set; }');
    expect(pagination).toContain('records % this.rows == 0 ? records / this.rows : records / this.rows + 1');
    const bff = readApp('src/app/api/pds/parity/route.ts');
    expect(bff).toContain('return NextResponse.json({ ok: true, data });');
    // Mảng trần mẫu + nhánh rỗng thật PageResult records=0/total=0.
    const antibiotic = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/AntibioticTypeController.cs');
    expect(antibiotic).toContain('resp.data = _svc.GetValidListByOrg(req.OrganizeId, req.typelevel, req.parentId);');
    const pharmacy = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyController.cs');
    expect(pharmacy).toContain('ParityPaging.PageResult(new List<RequisitionSelectVO>(), ParityPaging.ToPagination(req))');
  });

  it('không còn lọc lặng/fallback/Math.max ở 2 hàm; lỗi qua catch sẵn có', () => {
    const lib = readApp('src/lib/pds-parity.ts');
    const grid = lib.slice(lib.indexOf('export function normalizeGrid'), lib.indexOf('function searchableText'));
    expect(grid).not.toContain('.filter(');
    expect(grid).not.toContain('Math.max');
    expect(grid).not.toContain('??');
    const panel = readApp('src/components/ParityPanel.tsx');
    const state = panel.slice(panel.indexOf('export function parityListState'), panel.indexOf('export function ParityPanel'));
    expect(state).not.toContain('.filter(');
    expect(state).not.toContain('Math.max');
    expect(state).not.toContain('??');
    expect(panel).toContain("setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'))");
    expect(panel).toContain("setDetailError(friendlyErrorMessage(e, 'Không tải được chi tiết'))");
  });

  it('dữ liệu đúng spec giữ nguyên, lệch spec ném lỗi tường minh', () => {
    expect(normalizeGrid({ rows: [{ a: 1 }], total: 5, page: 2, records: 9 }).records).toBe(9);
    expect(parityListState({ rows: [], total: 0, page: 1, records: 0 })).toEqual({ rows: [], total: 0 });
    expect(parityListState([])).toEqual({ rows: [], total: 0 });
    expect(asArray([{ a: 1 }])).toEqual([{ a: 1 }]);
    for (const fn of [
      () => normalizeGrid({ rows: [{ a: 1 }, null], total: 1, page: 1, records: 1 }),
      () => parityListState({ rows: [{ a: 1 }], total: 0, page: 1, records: 1 }),
      () => asArray(null),
    ]) {
      expect(fn).toThrow('Dữ liệu lưới trả về không đúng định dạng');
    }
  });
});
