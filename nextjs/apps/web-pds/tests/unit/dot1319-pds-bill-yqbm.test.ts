import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1319 (residual W172 trong dot-1316-verify-report.md): panel hóa đơn
 * mua-thuoc (GetBillStoreGridJson -> PurchaseBillEntity
 * {Id,OrganizeId,fph,yqbm,fphszje,fpzt,CreatorCode,CreateTime,...})
 * bổ sung 2 cột đúng view gốc BillView.cshtml:
 * - yqbm: "Mã công ty dược" (string; PurchaseDmnService join yqbm=gys.gysCode)
 * - fphszje: "Tổng số tiền hóa đơn bao gồm thuế" (decimal, align right
 *   theo convention cột tiền pfj/lsj của portal)
 * Thứ tự gốc fph -> yqbm -> fphszje, giữ fpzt/CreateTime phía sau.
 * Entity không có field tên NCC nên panel hóa đơn vẫn không có cột
 * Nhà cung cấp/gysmc/gysName (gysName chỉ đúng ở panel đơn mua PurchaseVo).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
/** Lát panel từ endpoint tới ParityPanel kế tiếp (hoặc hết file). */
const panel = (src: string, endpoint: string) => {
  const i = src.indexOf(endpoint);
  expect(i, endpoint).toBeGreaterThanOrEqual(0);
  const rest = src.slice(i);
  const next = rest.indexOf('<ParityPanel', 1);
  return next === -1 ? rest : rest.slice(0, next);
};

describe('dot-1319 PDS hóa đơn mua yqbm/fphszje', () => {
  it('panel hóa đơn có yqbm + fphszje đúng nhãn gốc, đúng thứ tự', () => {
    const page = read('src/app/mua-thuoc/page.tsx');
    const bill = panel(page, '/api/Purchase/GetBillStoreGridJson');
    expect(bill).toContain("{ key: 'yqbm', header: 'Mã công ty dược' }");
    expect(bill).toContain(
      "{ key: 'fphszje', header: 'Tổng số tiền hóa đơn bao gồm thuế', align: 'right' }",
    );
    const order = ["'fph'", "'yqbm'", "'fphszje'", "'fpzt'", "'CreateTime'"].map((k) =>
      bill.indexOf(`{ key: ${k}`),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(bill).toContain("rowKey: 'fph'");
  });

  it('panel hóa đơn vẫn không bịa cột tên NCC; panel đơn mua giữ gysName', () => {
    const page = read('src/app/mua-thuoc/page.tsx');
    const bill = panel(page, '/api/Purchase/GetBillStoreGridJson');
    expect(bill).not.toContain('Nhà cung cấp');
    expect(bill).not.toContain("'gysmc'");
    expect(bill).not.toContain("'gysName'");
    const purchase = panel(page, '/api/Purchase/GetPurchaseGridJson');
    expect(purchase).toContain("{ key: 'gysName', header: 'Nhà cung cấp' }");
    expect(purchase).not.toContain("'yqbm'");
    expect(purchase).not.toContain("'fphszje'");
  });
});
