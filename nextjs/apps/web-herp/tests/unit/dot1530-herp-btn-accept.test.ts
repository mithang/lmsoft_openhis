import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERP_WRITE_ACTIONS, sanitizeHerpPayload, wrapHerpParamPayload,
} from '@/lib/herp-actions';

/**
 * dot-1530: residual dot-1493/1524 — btn_accept 3 trang mua hàng
 * đúng gốc Delivery/Bill/BillPay: chọn dòng mở form nghiệm thu
 * (DeliveryForm psyslx 1/2 + ystgs/ysbgs bắt buộc + ysbzsm;
 * BillForm/BillPayForm FPHSZJE prefill từ dòng, bắt buộc), POST
 * DeliveryAccept vo / BillAccept main YY132 (FPYSJG='1' cố định như
 * url gốc) / BillPayAccept main YY133. Endpoint + allowlist ack đã
 * có sẵn, không mở thêm; promptFields opt-in mới trong HerpViews
 * (nhiều ô, prefill, vào nested main/vo, hủy = không POST).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1530 Herp btn_accept giao-hang/hoa-don/thanh-toan', () => {
  it('allowlist write Accept đã có sẵn, payload nested giữ nguyên qua BFF', () => {
    expect(HERP_WRITE_ACTIONS.DeliveryAccept).toBe('ack');
    expect(HERP_WRITE_ACTIONS.BillAccept).toBe('ack');
    expect(HERP_WRITE_ACTIONS.BillPayAccept).toBe('ack');
    const vo = { vo: { PSMXBH: 'PS1', HCTBDM: 'HC1', SCPH: 'L1', PSL: 10, PSYSLX: '1', YSTGS: 9, YSBGS: 1, YSBZSM: '' } };
    expect(wrapHerpParamPayload('DeliveryAccept', sanitizeHerpPayload(vo))).toEqual(vo);
    const bill = { main: { FPID: 'FP1', FPDM: 'DM1', FPH: '001', QYBM: 'CTA', FPYSJG: '1', FPHSZJE: 123.45 } };
    expect(wrapHerpParamPayload('BillAccept', sanitizeHerpPayload(bill))).toEqual(bill);
    const pay = { main: { FPID: 'FP1', FPDM: 'DM1', FPH: '001', QYBM: 'CTA', FPHSZJE: 123.45 } };
    expect(wrapHerpParamPayload('BillPayAccept', sanitizeHerpPayload(pay))).toEqual(pay);
  });

  it('giao-hang btn_accept đúng DeliveryForm gốc', () => {
    const page = read('src/app/mua-hang/giao-hang/page.tsx');
    expect(page).toContain("label: 'Nghiệm thu chi tiết', action: 'DeliveryAccept'");
    expect(page).toContain(
      "nestedParams: { key: 'vo', params: { PSMXBH: 'PSMXBH', HCTBDM: 'HCTBDM', SCPH: 'SCPH', PSL: 'PSL' }, numberParams: ['PSL'] }",
    );
    expect(page).toContain("name: 'PSYSLX'");
    expect(page).toContain("allowedValues: ['1', '2']");
    expect(page).toContain('Kiểm nghiệm trước');
    expect(page).toContain('Nghiệm thu thử nghiệm');
    expect(page).toContain("requiredMessage: 'Số lượng nghiệm thu đạt lần này là bắt buộc'");
    expect(page).toContain("requiredMessage: 'Số lượng nghiệm thu không đạt lần này là bắt buộc'");
    expect(page).toContain("name: 'YSBZSM'");
  });

  it('hoa-don/thanh-toan btn_accept đúng BillForm/BillPayForm gốc', () => {
    const hoa = read('src/app/mua-hang/hoa-don/page.tsx');
    expect(hoa).toContain("label: 'Nghiệm thu chi tiết', action: 'BillAccept'");
    expect(hoa).toContain(
      "nestedParams: { key: 'main', params: { FPID: 'FPBH', FPDM: 'FPDM', FPH: 'FPH', QYBM: 'QYBM', FPYSJG: '=1' } }",
    );
    expect(hoa).toContain("defaultFromRow: 'FPHSZJE'");
    expect(hoa).toContain("requiredMessage: 'Tổng số tiền hóa đơn đã gồm thuế là bắt buộc'");
    const tt = read('src/app/mua-hang/thanh-toan/page.tsx');
    expect(tt).toContain("label: 'Xác nhận thanh toán', action: 'BillPayAccept'");
    expect(tt).toContain(
      "nestedParams: { key: 'main', params: { FPID: 'FPBH', FPDM: 'FPDM', FPH: 'FPH', QYBM: 'QYBM' } }",
    );
    expect(tt).not.toContain('FPYSJG');
    expect(tt).toContain("defaultFromRow: 'FPHSZJE'");
    expect(tt).toContain("requiredMessage: 'Tổng số tiền hóa đơn đã gồm thuế là bắt buộc'");
  });

  it('HerpViews promptFields: prefill dòng, vào nested, guard bắt buộc/số, hủy không POST', () => {
    const view = read('src/components/HerpViews.tsx');
    expect(view).toContain('promptFields?:');
    expect(view).toContain('defaultFromRow');
    expect(view).toContain(
      'a.nestedParams ? (payload[a.nestedParams.key] as Record<string, unknown>) : payload',
    );
    expect(view).toContain('f.requiredMessage ??');
    // dot-2094: prompt text chặn hex/scientific, không chỉ finite.
    expect(view).toContain('f.number && !isHerpPromptDecimalText(value)');
  });
});
