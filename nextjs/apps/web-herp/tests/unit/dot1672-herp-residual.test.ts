import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  RECEIPT_APPROVAL_DJLX_OPTIONS,
  herpReceiptDjlxFromQuery,
} from '@/lib/chung-tu';
import {
  APPLY_OUT_STOCK_PROCESSES,
  APPLY_OUT_STOCK_PROCESS_OPTIONS,
  APPLY_TYPE_OPTIONS,
  herpApplyOutStockSearchDates,
} from '@/lib/kho-grid';

/**
 * dot-1672 (xếp chồng dot-1663): residual kho/cap-phat lệch gốc
 * ApplyOutStock (trang duy nhất gọi ApplyBillInfoQueryV2):
 * applyProcesses 1..5 hiện cả Chờ xử lý/Không duyệt, fixed ngày
 * 2020..2030 ô trống, thiếu ddl Trạng thái lĩnh/Loại phiếu;
 * querystring djlx Approval/MyTemporaryCrkdj (kssj 1970-01-01)
 * Next chưa nhận (residual verify dot-1658); payload tự bọc
 * param jssj ngày thuần không cộng cuối ngày. kho/tra-ve gốc
 * DeliveryOfReturn là form tạo phiếu — cần vòng riêng có probe
 * ghi SaveDeliveryOfReturn, không đổi trong dot này.
 * productCode dot-1310 không đụng, không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const STORAGE =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/';
const BILL =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/OutOrInStorageBill/';

describe('dot-1672 Herp residual cap-phat + djlx querystring + param lồng', () => {
  it('gốc ApplyOutStock: applyProcesses 2,4,5, ngày -1 tháng, ddl lọc', () => {
    const view = readRepo(`${STORAGE}ApplyOutStock.cshtml`);
    expect(view).toContain('EnumApplyProcess.AuditApproved');
    expect(view).toContain('EnumApplyProcess.Distributing');
    expect(view).toContain('EnumApplyProcess.PartialCompletion');
    expect(view).toContain('applyProcesses:"@applyProcess"');
    expect(view).toContain('DateTime.Now.AddMonths(-1)');
    expect(view).toContain('DateTime.Now.AddHours(1)');
    expect(view).toContain('placeholder="Vui lòng nhập Số phiếu lĩnh"');
    const en = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Enum/EnumDB.cs',
    );
    expect(en).toContain('AuditApproved = 2');
    expect(en).toContain('Distributing = 4');
    expect(en).toContain('PartialCompletion = 5');
    const sql = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Bill/KfApplyOrderDmnService.cs',
    );
    expect(sql).toContain('ao.CreateTime BETWEEN @kssj AND @jssj');
    expect(sql).toContain('AND ao.applyProcess IN (');
  });

  it('option/ngày cap-phat: chỉ 2,4,5 + loại 1,2, kẹp cuối tháng', () => {
    expect(APPLY_OUT_STOCK_PROCESSES).toBe('2,4,5');
    expect(APPLY_OUT_STOCK_PROCESS_OPTIONS).toEqual([
      { value: '2', label: 'Đã duyệt' },
      { value: '4', label: 'Đang giao' },
      { value: '5', label: 'Hoàn thành một phần' },
    ]);
    expect(APPLY_TYPE_OPTIONS).toEqual([
      { value: '1', label: 'Khoa phòng lĩnh' },
      { value: '2', label: 'Kho lĩnh' },
    ]);
    expect(herpApplyOutStockSearchDates(new Date(Date.UTC(2026, 11, 20, 12)))).toEqual({
      oneMonthAgo: '2026-11-20', today: '2026-12-20',
    });
    // AddMonths(-1) kẹp: 31/03 -> 28/02; qua năm 15/01 -> 15/12.
    expect(herpApplyOutStockSearchDates(new Date(Date.UTC(2026, 2, 31, 12))).oneMonthAgo)
      .toBe('2026-02-28');
    expect(herpApplyOutStockSearchDates(new Date(Date.UTC(2026, 0, 15, 12))).oneMonthAgo)
      .toBe('2025-12-15');
    const page = read('src/app/kho/cap-phat/page.tsx');
    expect(page).toContain('applyProcesses: APPLY_OUT_STOCK_PROCESSES');
    // Chuỗi cũ chỉ còn trong comment giải thích; code không gửi nữa.
    expect(page).not.toContain("applyProcesses: '1,2,3,4,5'");
    expect(page).not.toContain('2020-01-01');
    expect(page).toContain("name: 'applyProcess'");
    expect(page).toContain("name: 'applyType'");
    expect(page).toContain('defaultValue: oneMonthAgo');
  });

  it('BFF: ApplyBillQuery/V2 jssj phẳng cuối ngày, datetime giữ nguyên', () => {
    for (const action of ['ApplyBillQuery', 'ApplyBillQueryV2']) {
      expect(wrapHerpParamPayload(action, { jssj: '2026-12-20' }))
        .toEqual({ jssj: '2026-12-20T23:59:59' });
      expect(wrapHerpParamPayload(action, { jssj: '2026-12-20 10:00:00' }))
        .toEqual({ jssj: '2026-12-20 10:00:00' });
    }
  });

  it('gốc querystring djlx: Approval/MyTemporary kssj 1970-01-01', () => {
    for (const f of ['Approval.cshtml', 'MyTemporaryCrkdj.cshtml']) {
      const view = readRepo(`${BILL}${f}`);
      expect(view).toContain('var djlx = getQueryString("djlx");');
      expect(view).toContain('$("#txtStartDate").val("1970-01-01");');
      expect(view).toContain('$("#ddlDJLX").val(djlx);');
    }
    // Fail-closed: chỉ giá trị thuộc dropdown trang.
    expect(herpReceiptDjlxFromQuery('3', RECEIPT_APPROVAL_DJLX_OPTIONS)).toBe('3');
    expect(herpReceiptDjlxFromQuery('7', RECEIPT_APPROVAL_DJLX_OPTIONS)).toBeUndefined();
    expect(herpReceiptDjlxFromQuery('1', [{ value: '1' }])).toBe('1');
    expect(herpReceiptDjlxFromQuery('2', [{ value: '1' }])).toBeUndefined();
    expect(herpReceiptDjlxFromQuery(['1'], RECEIPT_APPROVAL_DJLX_OPTIONS)).toBeUndefined();
    expect(herpReceiptDjlxFromQuery(undefined, RECEIPT_APPROVAL_DJLX_OPTIONS)).toBeUndefined();
    expect(herpReceiptDjlxFromQuery('1 OR 1=1', RECEIPT_APPROVAL_DJLX_OPTIONS)).toBeUndefined();
    const duyet = read('src/app/chung-tu/duyet/page.tsx');
    expect(duyet).toContain('herpReceiptDjlxFromQuery');
    expect(duyet).toContain("djlxQuery ? '1970-01-01' : today");
    expect(duyet).toContain('defaultValue: djlxQuery');
    const tamLuu = read('src/app/chung-tu/tam-luu/page.tsx');
    expect(tamLuu).toContain("djlxQuery ? '1970-01-01' : today");
  });

  it('BFF param tự bọc: jssj ngày thuần cộng cuối ngày, không bọc lồng', () => {
    expect(wrapHerpParamPayload('ReceiptMain', {
      from: 'approval', param: { shzt: '0', jssj: '2026-12-20' },
    })).toEqual({
      from: 'approval', param: { shzt: '0', jssj: '2026-12-20T23:59:59' },
    });
    // Datetime/kiểu lạ/param không phải object: giữ nguyên.
    expect(wrapHerpParamPayload('ReceiptMain', {
      param: { jssj: '2026-12-20T10:00:00' },
    })).toEqual({ param: { jssj: '2026-12-20T10:00:00' } });
    expect(wrapHerpParamPayload('ReceiptMain', { param: { jssj: 20261220 } }))
      .toEqual({ param: { jssj: 20261220 } });
    expect(wrapHerpParamPayload('ReceiptMain', { param: 'x' }))
      .toEqual({ param: 'x' });
    expect(wrapHerpParamPayload('LossProfitList', {
      param: { endTime: '2026-12-20' },
    })).toEqual({ param: { endTime: '2026-12-20T23:59:59' } });
  });

  it('tra-ve giữ nguyên ReturnedGrid (form gốc cần vòng riêng)', () => {
    const origin = readRepo(`${STORAGE}DeliveryOfReturn.cshtml`);
    expect(origin).toContain('/StorageManage/Storage/SaveDeliveryOfReturn');
    expect(origin).toContain('newtouchLocalDataGrid');
    const page = read('src/app/kho/tra-ve/page.tsx');
    expect(page).toContain("action: 'ReturnedGrid'");
  });
});
