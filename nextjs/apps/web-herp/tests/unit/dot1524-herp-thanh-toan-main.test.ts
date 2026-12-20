import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeHerpPayload, wrapHerpParamPayload } from '@/lib/herp-actions';

/**
 * dot-1524: residual dot-1493 — thanh-toan bọc `main` QYBM đúng gốc
 * BillPay.cshtml getPostData {QSRQ,JZRQ,QYBM,FPDM:' ',FPH:' ',
 * FPBHCXTJ:' '} (backend BillPayGridRequest.main =
 * PurchaseMainYY157, gửi qybm phẳng bị bỏ); ô ngày mặc định đầu
 * tháng -> hôm nay + guard getDaysBetween > 30 "Ngày không được
 * vượt quá 30 ngày"; cursor giao-hang psmxbhcxtj='' / hoa-don
 * fpmxbhcxtj='1' cố định như postData gốc Delivery/Bill (không
 * nhập tay); optionsAutoSelectFirst không tự tải lưới khi
 * manualLoad (residual verify dot-1493).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1524 Herp thanh-toan main + cursor cố định', () => {
  it('BFF bọc BillPayGrid vào main đúng getPostData gốc', () => {
    expect(wrapHerpParamPayload('BillPayGrid', {
      qybm: 'CTA', QSRQ: '2026-12-01', JZRQ: '2026-12-20',
    })).toEqual({
      main: {
        QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA',
        FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ',
      },
    });
    // Client khai FPDM/FPH/FPBHCXTJ khác cũng bị ghi đè ' ' cố định gốc.
    expect(wrapHerpParamPayload('BillPayGrid', {
      qybm: 'CTA', QSRQ: '20261201', JZRQ: '20261220',
      FPDM: 'X', FPH: 'Y', FPBHCXTJ: 'Z',
    })).toEqual({
      main: {
        QSRQ: '20261201', JZRQ: '20261220', QYBM: 'CTA',
        FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ',
      },
    });
    // Thiếu ngày/mã: giữ khóa '' như getPostData gốc luôn gửi đủ khóa.
    expect(wrapHerpParamPayload('BillPayGrid', {})).toEqual({
      main: { QSRQ: '', JZRQ: '', QYBM: '', FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ' },
    });
    // Đã có main thì giữ nguyên (không bọc hai lớp).
    const already = { main: { QYBM: 'CTA' } };
    expect(wrapHerpParamPayload('BillPayGrid', already)).toEqual(already);
    // Sanitize trước bọc: QSRQ rỗng bị bỏ (regex ngày) rồi bọc lại ''.
    expect(wrapHerpParamPayload('BillPayGrid', sanitizeHerpPayload({
      qybm: 'CTA', QSRQ: '', JZRQ: '2026-12-20',
    }))).toEqual({
      main: {
        QSRQ: '', JZRQ: '20261220', QYBM: 'CTA',
        FPDM: ' ', FPH: ' ', FPBHCXTJ: ' ',
      },
    });
  });

  it('giao-hang/hoa-don cursor cố định, không ô nhập tay, payload phẳng nguyên', () => {
    const giao = read('src/app/mua-hang/giao-hang/page.tsx');
    expect(giao).toContain("fixedParams: { psmxbhcxtj: '' }");
    expect(giao).not.toContain("{ name: 'psmxbhcxtj'");
    const hoa = read('src/app/mua-hang/hoa-don/page.tsx');
    expect(hoa).toContain("fixedParams: { fpmxbhcxtj: '1' }");
    expect(hoa).not.toContain("{ name: 'fpmxbhcxtj'");
    // Backend DeliveryGridRequest/BillGridRequest phẳng qybm+cursor.
    expect(wrapHerpParamPayload('DeliveryGrid', { qybm: 'CTA', psmxbhcxtj: '' }))
      .toEqual({ qybm: 'CTA', psmxbhcxtj: '' });
    expect(wrapHerpParamPayload('BillGrid', { qybm: 'CTA', fpmxbhcxtj: '1' }))
      .toEqual({ qybm: 'CTA', fpmxbhcxtj: '1' });
    // sanitize giữ psmxbhcxtj='' (không khớp regex ngày) như gốc gửi ''.
    expect(sanitizeHerpPayload({ qybm: 'CTA', psmxbhcxtj: '' }))
      .toEqual({ qybm: 'CTA', psmxbhcxtj: '' });
  });

  it('thanh-toan ô ngày mặc định đầu tháng -> hôm nay + guard 30 ngày', () => {
    const page = read('src/app/mua-hang/thanh-toan/page.tsx');
    expect(page).toContain("{ name: 'QSRQ', label: 'Từ ngày', type: 'date', defaultValue: firstOfMonth }");
    expect(page).toContain("{ name: 'JZRQ', label: 'Đến ngày', type: 'date', defaultValue: today }");
    expect(page).toContain(
      "searchDateRange30: { startField: 'QSRQ', endField: 'JZRQ', message: 'Ngày không được vượt quá 30 ngày' }",
    );
    expect(page).toContain(
      "{ name: 'qybm', label: 'Nhà cung cấp', placeholder: 'Vui lòng chọn nhà cung cấp', required: true, supplierSelector: true }",
    );
    const view = read('src/components/HerpViews.tsx');
    expect(view).toContain('searchDateRange30?:');
    // getDaysBetween gốc: Math.abs + Math.round theo ngày, > 30 chặn.
    expect(view).toContain('Math.round(Math.abs(end - start) / 86_400_000) > 30');
  });

  it('optionsAutoSelectFirst không tự tải lưới khi manualLoad', () => {
    const view = read('src/components/HerpViews.tsx');
    expect(view).toContain(
      'if ((config.searchFields ?? []).some((f) => f.optionsAutoSelectFirst) && !config.manualLoad) {',
    );
  });
});
