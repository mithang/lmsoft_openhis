import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1389 (xếp chồng dot-1381): rowActions dieu-chinh-gia gửi
 * ids:'Id' nhưng PriceApprovalList -> GetPriceAdjustmentList ->
 * VPriceAdjustmentInfoEntity chỉ trả khóa wztjId (SQL SELECT
 * pa.wztjId..., VO không có property Id) nên Duyệt/Thực thi gửi
 * ids rỗng. Gốc PriceAdjustmentApproval.cshtml ValidateData ghép
 * tjIds từ rowsDataArray[i].wztjId rồi POST {ids: tjIds}. Sửa cả 2
 * nút ids:'wztjId' + idField:'wztjId', không đổi payload/filter khác.
 * Rà toàn Herp: không trang nào khác còn ids:'Id'.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return pageFiles(p);
    return e.name === 'page.tsx' ? [p] : [];
  });
}

describe('dot-1389 Herp dieu-chinh-gia ids=wztjId', () => {
  it('cả 2 rowAction Duyệt/Thực thi lấy ids từ wztjId, giữ payload/filter', () => {
    const src = read('src/app/dieu-chinh-gia/page.tsx');
    expect(src).toContain(
      "{ label: 'Duyệt', action: 'PriceApproval', params: { ids: 'wztjId', operationType: '=1' }",
    );
    expect(src).toContain(
      "{ label: 'Thực thi', action: 'PriceExecute', params: { ids: 'wztjId' }",
    );
    expect(src).not.toContain("ids: 'Id'");
    expect(src).toContain("idField: 'wztjId'");
    // Không đổi action đọc/filter/cột.
    expect(src).toContain("action: 'PriceApprovalList'");
    expect(src).toContain("{ name: 'inputCode', label: 'Mã tra nhanh' }");
    expect(src).toContain("{ name: 'shzt', label: 'Trạng thái duyệt'");
    expect(src).toContain('columns: PRICE_ADJUSTMENT_COLUMNS');
  });

  it('mô phỏng runRowAction: row thật (chỉ wztjId, không Id) cho ids đúng', () => {
    const src = read('src/app/dieu-chinh-gia/page.tsx');
    const sources = [...src.matchAll(/ids: '([^']+)'/g)].map((m) => m[1]);
    expect(sources).toEqual(['wztjId', 'wztjId']);
    // Row đúng shape API trả: khóa wztjId, không có Id.
    const row: Record<string, unknown> = { wztjId: 'guid-1389', shzt: '0' };
    // HerpViews.runRowAction: payload[param] = fmt(row[src] ?? '').
    const payloadIds = sources.map((s) => String(row[s] ?? ''));
    expect(payloadIds).toEqual(['guid-1389', 'guid-1389']);
    // Discriminating: khóa cũ 'Id' cho ids rỗng trên cùng row.
    expect(String(row['Id'] ?? '')).toBe('');
  });

  it('khóa thật trong SQL + VO: wztjId có, Id không có', () => {
    const svc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Product/WzPriceAdjustmentDmnService.cs',
    );
    const select = svc.match(/SELECT pa\.wztjId[\s\S]*?FROM dbo\.wz_priceAdjustment/)?.[0] ?? '';
    expect(select).toContain('pa.wztjId');
    expect(select).not.toMatch(/\bpa\.Id\b/);
    expect(select).not.toMatch(/(^|[\s,])Id([\s,]|$)/);

    const vo = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_PriceAdjustmentInfoEntity.cs',
    );
    const props = [...vo.matchAll(/public [\w?]+ (\w+) \{ get; set; \}/g)].map((m) => m[1]);
    expect(props).toContain('wztjId');
    expect(props).not.toContain('Id');
  });

  it('gốc .NET ValidateData ghép ids từ wztjId', () => {
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Views/PriceAdjustment/PriceAdjustmentApproval.cshtml',
    );
    expect(view).toContain('rowsDataArray[i].wztjId');
    expect(view).toContain('data: { ids: tjIds, operationType: operationType }');
    expect(view).toContain('data: { ids: tjIds}');
  });

  it('rà toàn Herp: không trang nào còn ids:\'Id\'', () => {
    const files = pageFiles(join(process.cwd(), 'src/app'));
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toContain("ids: 'Id'");
      expect(src, f).not.toContain('ids: "Id"');
    }
  });
});
