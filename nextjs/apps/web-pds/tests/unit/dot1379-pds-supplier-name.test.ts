import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1379 (residual dot-1319): tên công ty dược cho hóa đơn mua.
 * Backend: PurchaseBillRepo.GetBillStoreGridJson left join
 * [NewtouchHIS_Base].[dbo].[xt_ypgys] gys on fp.yqbm=gys.gysCode
 * and fp.OrganizeId=gys.OrganizeId and fp.zt=gys.zt (cùng khóa
 * PurchaseDmnService dùng cho cgmx/fpmx), select fp.*, gys.gysmc yqmc,
 * trả PurchaseBillVO (mọi field PurchaseBillEntity + yqmc).
 * FE: cột yqmc "Tên công ty dược" ngay sau yqbm; rowKey/filter/payload ghi
 * giữ nguyên (InsertItem vẫn ghi PurchaseBillEntity, không đụng).
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const INFRA = 'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure';
const panel = (src: string, endpoint: string) => {
  const i = src.indexOf(endpoint);
  expect(i, endpoint).toBeGreaterThanOrEqual(0);
  const rest = src.slice(i);
  const next = rest.indexOf('<ParityPanel', 1);
  return next === -1 ? rest : rest.slice(0, next);
};

describe('dot-1379 PDS tên công ty dược hóa đơn (yqmc)', () => {
  it('VO giữ mọi field entity + yqmc, không field bịa', () => {
    const vo = readRepo(`${INFRA}/VO/PurchaseBillVO.cs`);
    for (const f of [
      'public string Id { get; set; }',
      'public string OrganizeId { get; set; }',
      'public string fph { get; set; }',
      'public string yqbm { get; set; }',
      'public string yqmc { get; set; }',
      'public decimal fphszje { get; set; }',
      'public string fpzt { get; set; }',
      'public string CreatorCode { get; set; }',
      'public DateTime CreateTime { get; set; }',
      'public DateTime? LastModifyTime { get; set; }',
      'public string LastModifierCode { get; set; }',
      'public string zt { get; set; }',
    ]) {
      expect(vo, f).toContain(f);
    }
    expect(vo).not.toContain('gysmc { get; set; }');
    expect(vo).not.toContain('gysName');
  });

  it('SQL left join xt_ypgys đúng khóa gốc, filter/param giữ nguyên', () => {
    const repo = readRepo(`${INFRA}/Purchase/PurchaseBillRepo.cs`);
    expect(repo).toContain('select fp.*, gys.gysmc yqmc from xt_yp_fp fp');
    expect(repo).toContain(
      'left join [NewtouchHIS_Base].[dbo].[xt_ypgys] gys on fp.yqbm=gys.gysCode and fp.OrganizeId=gys.OrganizeId and fp.zt=gys.zt',
    );
    expect(repo).toContain('where fp.zt=1 and fp.organizeId=@OrganizeId');
    expect(repo).toContain("fp.createtime BETWEEN @kssj  AND  @jssj+' 23:59:59'");
    expect(repo).toContain('sql += " and fp.fpzt=@fpzt"');
    expect(repo).toContain('sql += " and fp.fph like @fph"');
    expect(repo).toContain('QueryWithPage<PurchaseBillVO>(sql, pagination, parms.ToArray())');
    // Đường ghi không đổi: InsertItem vẫn ghi entity xt_yp_fp.
    expect(repo).toContain('PurchaseBillEntity dbEntity = new PurchaseBillEntity();');
    expect(repo).toContain('dbEntity.yqbm = entity.YQBM;');
    const iface = readRepo(`${INFRA}/IRepository/Purchase/IPurchaseBillRepo.cs`);
    expect(iface).toContain('IList<PurchaseBillVO> GetBillStoreGridJson(');
  });

  it('FE cột yqmc cạnh yqbm, thứ tự + rowKey giữ nguyên', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    const bill = panel(page, '/api/Purchase/GetBillStoreGridJson');
    expect(bill).toContain("{ key: 'yqbm', header: 'Mã công ty dược' }");
    expect(bill).toContain("{ key: 'yqmc', header: 'Tên công ty dược' }");
    const order = ["'fph'", "'yqbm'", "'yqmc'", "'fphszje'", "'fpzt'", "'CreateTime'"].map(
      (k) => bill.indexOf(`{ key: ${k}`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(bill).toContain("rowKey: 'fph'");
    expect(bill).not.toContain("'gysmc'");
    expect(bill).not.toContain("'gysName'");
    // Panel đơn mua + form ghi không lẫn yqmc.
    const purchase = panel(page, '/api/Purchase/GetPurchaseGridJson');
    expect(purchase).not.toContain("'yqmc'");
    expect(page).toContain("endpoint: '/api/Purchase/SubmitPurchase'");
  });
});
