import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  ORDER_TYPE_OPTIONS,
  PLAN_AUDIT_STATE_OPTIONS,
  herpPurchaseSearchDates,
} from '@/lib/mua-hang';

/**
 * dot-1663 (xếp chồng dot-1658): (1) fix-forward verify
 * dot-1658 — tam-luu from='temporary' chưa đúng gốc
 * MyTemporaryCrkdj gọi SelectReceiptMainInfo?from=approval;
 * (2) tìm kiếm mua-hang/ke-hoach/don-hang/tra-hang lệch gốc
 * PurchasingPlanQuery/PurchaseOrderQuery/Purchase Index+
 * ReIndex: don-hang thiếu orderType/orderProcess nên backend
 * OrderInfo ?? 0/0 chỉ hiện phiếu lưu tạm chờ xử lý, 4 trang
 * ngày trống hiện mọi thời gian (1900..2999), jssj ô date
 * cắt mất phiếu ngày kết thúc (BETWEEN). productCode
 * dot-1310 không đụng, không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const BILL =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/';
const PURCHASE =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/PurchaseManage/Views/Purchase/';

describe('dot-1663 Herp residual mua-hang + tam-luu from', () => {
  it('gốc tam-luu: MyTemporary from=approval như Approval, Query from=query', () => {
    const temp = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/OutOrInStorageBill/MyTemporaryCrkdj.cshtml',
    );
    expect(temp).toContain(
      'url: "/OutOrInStorageBill/SelectReceiptMainInfo?from=approval"',
    );
    expect(temp).not.toContain('from=temporary');
    const api = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(api).toContain('case "approval":');
    expect(api).not.toContain('case "temporary":');
    const sql = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Bill/KfCrkdjDmnService.cs',
    );
    expect(sql).toContain('case "approval":');
    expect(sql).toContain(
      'sql.AppendLine("AND (ckkf.Id=@warehouseId OR rkkf.Id=@warehouseId) ");',
    );
    const page = read('src/app/chung-tu/tam-luu/page.tsx');
    expect(page).toContain("fixedParams: { from: 'approval', shzt: '4' }");
    expect(page).not.toContain("from: 'temporary'");
    // Xóa tạm lưu là row action riêng, không phụ thuộc from.
    expect(page).toContain("action: 'DeleteTemporaryCrkdj'");
  });

  it('gốc ke-hoach/don-hang: sentinel Tất cả, ngày đầu tháng, orderProcess ẩn', () => {
    const plan = readRepo(`${BILL}PurchasingPlan/PurchasingPlanQuery.cshtml`);
    expect(plan).toContain(
      '@Html.DropDownList("auditState", EnumAuditState.Waiting.ToDescSelectList(), "Tất cả"',
    );
    expect(plan).toContain('value="@DateTime.Now.ToString("yyyy-MM-01 00:00:00")"');
    expect(plan).toContain('DateTime.Now.AddHours(2)');
    expect(plan).toContain(
      'var auditState = $("#auditState").val() === "" ? -1 : $("#auditState").val();',
    );
    expect(plan).toContain('placeholder="Số phiếu kế hoạch"');
    const order = readRepo(`${BILL}PurchasingOrder/PurchaseOrderQuery.cshtml`);
    expect(order).toContain(
      '@Html.DropDownList("orderType", EnumOrderTypeHrp.TempOrder.ToDescSelectList(), "Tất cả"',
    );
    expect(order).toContain('display:none');
    expect(order).toContain(
      'var orderType = $("#orderType").val() === "" ? -1 : $("#orderType").val();',
    );
    expect(order).toContain(
      'var orderProcess = $("#orderProcess").val() === "" ? -2 : $("#orderProcess").val();',
    );
    expect(order).toContain('value="@DateTime.Now.ToString("yyyy-MM-01 00:00")"');
    expect(order).toContain('placeholder="Số đơn mua sắm"');
    const api = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Bill.cs',
    );
    // Thiếu orderType/orderProcess -> 0/0 chỉ lưu tạm + chờ xử lý.
    expect(api).toContain('req.orderType ?? 0, req.orderProcess ?? 0');
    expect(api).toContain('req.auditState ?? -1');
    const enums = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Enum/EnumDB.cs',
    );
    expect(enums).toContain('TempOrder = 0');
    expect(enums).toContain('OfficialOrder = 1');
    expect(enums).toContain('BadOrder = 2');
    expect(enums).toContain('Temporary = 4');
  });

  it('gốc mua-hang/tra-hang: kssj -6 tháng, jssj hôm nay, SQL tự cuối ngày', () => {
    for (const view of ['Index.cshtml', 'ReIndex.cshtml']) {
      const src = readRepo(`${PURCHASE}${view}`);
      expect(src).toContain('value="@DateTime.Now.AddMonths(-6).ToString("dd/MM/yyyy")"');
      expect(src).toContain('value="@DateTime.Now.ToString("dd/MM/yyyy")"');
    }
    for (const repo of ['ReturnedRepo.cs', 'PurchaseRepo.cs']) {
      const src = readRepo(
        `Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Repository/Purchase/${repo}`,
      );
      expect(src).toContain("BETWEEN @kssj  AND  @jssj+' 23:59:59'");
    }
  });

  it('option sentinel + helper ngày (kẹp cuối tháng như AddMonths)', () => {
    expect(PLAN_AUDIT_STATE_OPTIONS.map((o) => o.value)).toEqual(
      ['-1', '0', '1', '2', '3', '4'],
    );
    expect(ORDER_TYPE_OPTIONS).toEqual([
      { value: '-1', label: 'Tất cả' },
      { value: '0', label: 'Phiếu lưu tạm' },
      { value: '1', label: 'Phiếu chính thức' },
      { value: '2', label: 'Phiếu hủy' },
    ]);
    expect(herpPurchaseSearchDates(new Date(Date.UTC(2026, 11, 20, 12)))).toEqual({
      firstOfMonth: '2026-12-01',
      today: '2026-12-20',
      sixMonthsAgo: '2026-06-20',
    });
    // 31/08 - 6 tháng = 28/02 (AddMonths kẹp), không tràn 03/03.
    expect(herpPurchaseSearchDates(new Date(Date.UTC(2026, 7, 31, 12))).sixMonthsAgo)
      .toBe('2026-02-28');
    expect(herpPurchaseSearchDates(new Date(Date.UTC(2026, 0, 15, 12))).sixMonthsAgo)
      .toBe('2025-07-15');
  });

  it('BFF jssj cuối ngày chỉ Plan/Order phẳng, không Returned/Purchase', () => {
    for (const action of ['PlanInfo', 'OrderInfo', 'TempOrderInfo']) {
      const payload: Record<string, unknown> = {
        kssj: '2026-12-01', jssj: '2026-12-20',
      };
      wrapHerpParamPayload(action, payload);
      expect(payload).toEqual({
        kssj: '2026-12-01', jssj: '2026-12-20T23:59:59',
      });
    }
    // Datetime giữ nguyên, kiểu lạ không đụng (fail-closed).
    const dt: Record<string, unknown> = { jssj: '2026-12-20 10:00:00' };
    wrapHerpParamPayload('OrderInfo', dt);
    expect(dt).toEqual({ jssj: '2026-12-20 10:00:00' });
    const bad: Record<string, unknown> = { jssj: 20261220 };
    wrapHerpParamPayload('PlanInfo', bad);
    expect(bad).toEqual({ jssj: 20261220 });
    // SQL Returned/Purchase tự +' 23:59:59' nên không cộng thêm.
    for (const action of ['ReturnedGrid', 'PurchaseGrid']) {
      const payload: Record<string, unknown> = { jssj: '2026-12-20' };
      wrapHerpParamPayload(action, payload);
      expect(payload).toEqual({ jssj: '2026-12-20' });
    }
  });

  it('wiring 4 trang mua-hang đúng mặc định gốc', () => {
    const plan = read('src/app/mua-hang/ke-hoach/page.tsx');
    expect(plan).toContain("placeholder: 'Số phiếu kế hoạch'");
    expect(plan).toContain(
      "name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: firstOfMonth",
    );
    expect(plan).toContain(
      "name: 'auditState', label: 'Trạng thái duyệt', type: 'select', defaultValue: '-1', optionsNoEmpty: true, options: PLAN_AUDIT_STATE_OPTIONS",
    );
    const order = read('src/app/mua-hang/don-hang/page.tsx');
    expect(order).toContain("fixedParams: { orderProcess: '-2' }");
    expect(order).toContain(
      "name: 'orderType', label: 'Loại đơn hàng', type: 'select', defaultValue: '-1', optionsNoEmpty: true, options: ORDER_TYPE_OPTIONS",
    );
    expect(order).toContain("placeholder: 'Số đơn mua sắm'");
    expect(order).not.toContain("name: 'orderProcess'");
    for (const page of [
      read('src/app/mua-hang/page.tsx'),
      read('src/app/mua-hang/tra-hang/page.tsx'),
    ]) {
      expect(page).toContain(
        "name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: sixMonthsAgo",
      );
      expect(page).toContain(
        "name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today",
      );
      expect(page).not.toContain('Shell.tsx');
    }
  });
});
