import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  RECEIPT_APPROVAL_DJLX_OPTIONS,
  RECEIPT_SHZT_OPTIONS,
} from '@/lib/chung-tu';

/**
 * dot-1658 (xếp chồng dot-1650): tìm kiếm 3 trang chứng từ lệch
 * gốc OutOrInStorageBill Query/Approval/MyTemporaryCrkdj.
 * Gốc: txtStartDate hôm nay 00:00, txtEndDate hôm nay+1/2 giờ
 * (datetime), initShzt mặc định Waiting=0 với option
 * QueryCommonAuditState ('' ==Tất cả== + 0..3, không Temporary),
 * ddlDJLX theo trang/cấp kho, ô deliveryNo, MyTemporary luôn
 * gửi shzt=Temporary(4) + djlx mặc định Wbrk=1. Next trước đây:
 * chung-tu/duyet ngày trống (backend 1900..2999), shzt trống
 * (SQL auditState<>'4' hiện mọi trạng thái), duyet thiếu
 * shzt/djlx/deliveryNo, tam-luu không ô tìm kiếm và không gửi
 * shzt nên hiện chứng từ KHÔNG tạm lưu. Ô date jssj gửi nguyên
 * yyyy-mm-dd = 00:00, SQL CreateTime BETWEEN cắt mất chứng từ
 * trong ngày kết thúc. productCode dot-1310 không đụng,
 * không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const VIEW =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/OutOrInStorageBill/';

describe('dot-1658 Herp residual tìm kiếm chứng từ', () => {
  it('gốc: mặc định ngày hôm nay, Waiting, deliveryNo, Temporary cố định', () => {
    for (const view of ['Query.cshtml', 'Approval.cshtml', 'MyTemporaryCrkdj.cshtml']) {
      const src = readRepo(`${VIEW}${view}`);
      expect(src).toContain('value="@DateTime.Now.ToString("dd/MM/yyyy 00:00:00")"');
      expect(src).toContain('id="deliveryNo"');
      expect(src).toContain('deliveryNo: deliveryNo');
    }
    expect(readRepo(`${VIEW}Query.cshtml`)).toContain('DateTime.Now.AddHours(2)');
    expect(readRepo(`${VIEW}Approval.cshtml`)).toContain('DateTime.Now.AddHours(1)');
    for (const view of ['Query.cshtml', 'Approval.cshtml']) {
      const src = readRepo(`${VIEW}${view}`);
      expect(src).toContain("$('#ddlSHZT').val('@((int)EnumAuditState.Waiting)')");
      expect(src).toContain('QueryCommonAuditState');
    }
    const temp = readRepo(`${VIEW}MyTemporaryCrkdj.cshtml`);
    expect(temp).toContain('shzt: @((int)EnumAuditState.Temporary)');
    expect(temp).toContain('$("#ddlDJLX").val(@((int)EnumOutOrInStorageBillType.Wbrk));');
    expect(temp).toContain('var djlxItemStrs = "1";');
    const controller = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Controllers/OutOrInStorageBillController.cs',
    );
    expect(controller).toContain('new { id = "", text = "==Tất cả==" }');
    expect(controller).not.toContain('EnumAuditState.Temporary, text');
    const sql = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Bill/KfCrkdjDmnService.cs',
    );
    expect(sql).toContain('dj.CreateTime BETWEEN @kssj AND @jssj');
    expect(sql).toContain('AND dj.auditState<>');
    expect(sql).toContain('AND dj.deliveryNo like');
  });

  it('wrap ReceiptMain: lồng param, jssj ngày thuần -> cuối ngày, datetime giữ nguyên', () => {
    const payload: Record<string, unknown> = {
      from: 'temporary', shzt: '4', kssj: '2026-12-20', jssj: '2026-12-20',
      djlx: '1', deliveryNo: 'GH1', page: 1,
    };
    wrapHerpParamPayload('ReceiptMain', payload);
    expect(payload).toEqual({
      from: 'temporary', page: 1,
      param: {
        shzt: '4', kssj: '2026-12-20', jssj: '2026-12-20T23:59:59',
        djlx: '1', deliveryNo: 'GH1',
      },
    });
    const dt: Record<string, unknown> = { jssj: '2026-12-20 10:00:00' };
    wrapHerpParamPayload('ReceiptMain', dt);
    expect(dt).toEqual({ param: { jssj: '2026-12-20 10:00:00' } });
    const empty: Record<string, unknown> = { from: 'query', shzt: '' };
    wrapHerpParamPayload('ReceiptMain', empty);
    expect(empty).toEqual({ from: 'query' });
    const bff = read('src/lib/herp-bff.ts');
    expect(bff).toContain('wrapHerpParamPayload(action, payload);');
    expect(bff).not.toContain("action === 'ReceiptMain'");
  });

  it('option shzt 0..3 không Temporary, djlx duyệt 1..5 không 7', () => {
    expect(RECEIPT_SHZT_OPTIONS.map((o) => o.value)).toEqual(['0', '1', '2', '3']);
    expect(RECEIPT_APPROVAL_DJLX_OPTIONS.map((o) => o.value)).toEqual(
      ['1', '2', '3', '4', '5'],
    );
  });

  it('wiring 3 trang: hôm nay, shzt mặc định/cố định, deliveryNo, djlx', () => {
    const chungTu = read('src/app/chung-tu/page.tsx');
    const duyet = read('src/app/chung-tu/duyet/page.tsx');
    const tamLuu = read('src/app/chung-tu/tam-luu/page.tsx');
    // Deep-link djlx (duyet/tam-luu): kssj=1970-01-01 để thấy chứng
    // từ cũ của loại đó, không deep-link vẫn mặc định hôm nay.
    expect(chungTu).toContain("name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today");
    for (const page of [duyet, tamLuu]) {
      expect(page).toContain("name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: djlxQuery ? '1970-01-01' : today");
    }
    for (const page of [chungTu, duyet, tamLuu]) {
      expect(page).toContain("name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today");
      expect(page).toContain("name: 'deliveryNo', label: 'Số phiếu giao hàng'");
      expect(page).not.toContain('Shell.tsx');
    }
    for (const page of [chungTu, duyet]) {
      expect(page).toContain("name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0'");
      expect(page).toContain('options: RECEIPT_SHZT_OPTIONS');
    }
    expect(chungTu).toContain('options: RECEIPT_DJLX_OPTIONS');
    expect(duyet).toContain('options: RECEIPT_APPROVAL_DJLX_OPTIONS');
    expect(tamLuu).toContain("fixedParams: { from: 'approval', shzt: '4' }"); // dot-1663 fix-forward verify dot-1658: goc MyTemporary from=approval
    expect(tamLuu).toContain("name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '1'");
    expect(tamLuu).toContain("{ value: '1', label: 'Nhập kho ngoài' }");
  });
});
