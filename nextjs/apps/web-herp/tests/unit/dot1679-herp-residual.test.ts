import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  RECEIPT_SHZT_OPTIONS,
  herpReceiptSearchToday,
} from '@/lib/chung-tu';
import { herpWarehouseYgqFromQuery } from '@/lib/kho-grid';

/**
 * dot-1679 (xếp chồng dot-1672): residual lưới ReceiptMain
 * kho/nhap-kho|xuat-kho|xuat-truc-tiep lệch Query.cshtml gốc
 * (ngày/shzt trống -> hiện mọi thời gian/mọi trạng thái, thiếu
 * lọc pdh/fph/deliveryNo) và kho/ton-kho chưa nhận querystring
 * ygq=true của WarehouseStorageQuery gốc (link dashboard Vật tư
 * quá hạn). kho/tra-ve DeliveryOfReturn vẫn BLOCKED vòng riêng
 * có probe ghi, productCode dot-1310 không đụng, không Shell/HO71.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const BILL =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/OutOrInStorageBill/';
const STORAGE =
  'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/';

describe('dot-1679 Herp residual kho ReceiptMain + ygq querystring', () => {
  it('gốc Query: hôm nay, initShzt Waiting, lọc fph/pdh/deliveryNo', () => {
    const view = readRepo(`${BILL}Query.cshtml`);
    expect(view).toContain('value="@DateTime.Now.ToString("dd/MM/yyyy 00:00:00")"');
    expect(view).toContain('DateTime.Now.AddHours(2)');
    expect(view).toContain("$('#ddlSHZT').val('@((int)EnumAuditState.Waiting)')");
    expect(view).toContain('placeholder="Số hóa đơn"');
    expect(view).toContain('placeholder="Số phiếu"');
    expect(view).toContain('placeholder="Số phiếu giao hàng"');
    expect(view).toContain('/OutOrInStorageBill/SelectReceiptMainInfo?from=query');
    const sql = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Bill/KfCrkdjDmnService.cs',
    );
    expect(sql).toContain('AND dj.CreateTime BETWEEN @kssj AND @jssj');
    expect(sql).toContain("AND mx.fph like '%'+@fph+'%'");
    expect(sql).toContain("AND dj.deliveryNo like '%'+@deliveryNo+'%'");
    expect(sql).toContain("AND dj.Pdh like '%'+@pdh+'%'");
  });

  it('helper ngày hôm nay + shzt option 0..3 không Temporary', () => {
    expect(herpReceiptSearchToday(new Date(Date.UTC(2026, 11, 20, 12)))).toBe('2026-12-20');
    expect(herpReceiptSearchToday(new Date(Date.UTC(2026, 0, 5, 12)))).toBe('2026-01-05');
    expect(RECEIPT_SHZT_OPTIONS.map((o) => o.value)).toEqual(['0', '1', '2', '3']);
  });

  it('3 trang kho: shzt=0, ngày hôm nay, pdh/fph/deliveryNo, djlx giữ', () => {
    const pages: [string, string][] = [
      ['src/app/kho/nhap-kho/page.tsx', '1'],
      ['src/app/kho/xuat-kho/page.tsx', '2'],
      ['src/app/kho/xuat-truc-tiep/page.tsx', '3'],
    ];
    for (const [p, djlx] of pages) {
      const src = read(p);
      expect(src).toContain('const today = herpReceiptSearchToday();');
      expect(src).toContain(
        "{ name: 'shzt', label: 'Trạng thái duyệt', type: 'select', defaultValue: '0', optionsEmptyLabel: '==Tất cả==', options: RECEIPT_SHZT_OPTIONS }",
      );
      expect(src).toContain("{ name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today }");
      expect(src).toContain("{ name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }");
      expect(src).toContain("{ name: 'fph', label: 'Số hóa đơn', placeholder: 'Số hóa đơn' }");
      expect(src).toContain("{ name: 'pdh', label: 'Số phiếu', placeholder: 'Số phiếu' }");
      expect(src).toContain(
        `{ name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '${djlx}', options: RECEIPT_DJLX_OPTIONS }`,
      );
      expect(src).toContain(
        "{ name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' }",
      );
      expect(src).toContain("fixedParams: { from: 'query' }");
      // Không còn ô ngày trống cũ.
      expect(src).not.toContain("{ name: 'kssj', label: 'Từ ngày', type: 'date' }");
    }
  });

  it('gốc ton-kho: ygq=true tick Đã hết hạn, link dashboard, placeholder', () => {
    const view = readRepo(`${STORAGE}WarehouseStorageQuery.cshtml`);
    expect(view).toContain('var ygq = getQueryString("ygq");');
    expect(view).toContain('if (ygq != null && ygq === "true")');
    expect(view).toContain('placeholder="Phiên âm/Tên"');
    const home = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Application/Implementation/HomeApp.cs',
    );
    expect(home).toContain("menuUrl='/StorageManage/Storage/WarehouseStorageQuery?ygq=true'");
    const exp = readRepo(`${STORAGE}ExpiredStorageQuery.cshtml`);
    expect(exp).toContain('placeholder="Phiên âm/Tên"');
  });

  it('helper ygq fail-closed: chỉ đúng true mới tick', () => {
    expect(herpWarehouseYgqFromQuery('true')).toBe(true);
    expect(herpWarehouseYgqFromQuery('false')).toBe(false);
    expect(herpWarehouseYgqFromQuery('TRUE')).toBe(false);
    expect(herpWarehouseYgqFromQuery('1')).toBe(false);
    expect(herpWarehouseYgqFromQuery(['true'])).toBe(false);
    expect(herpWarehouseYgqFromQuery(undefined)).toBe(false);
  });

  it('wiring ton-kho/het-han: searchParams ygq + placeholder gốc', () => {
    const ton = read('src/app/kho/ton-kho/page.tsx');
    expect(ton).toContain('searchParams: Promise<{ ygq?: string | string[] }>');
    expect(ton).toContain('herpWarehouseYgqFromQuery((await searchParams).ygq)');
    expect(ton).toContain(
      "{ name: 'ygq', label: 'Đã hết hạn', type: 'checkbox', defaultValue: ygq ? 'true' : 'false', checkedValue: 'true', uncheckedValue: 'false' }",
    );
    expect(ton).toContain("placeholder: 'Phiên âm/Tên'");
    expect(read('src/app/kho/het-han/page.tsx')).toContain("placeholder: 'Phiên âm/Tên'");
    // tra-ve giữ nguyên BLOCKED, không tự dựng form DeliveryOfReturn.
    const traVe = read('src/app/kho/tra-ve/page.tsx');
    expect(traVe).toContain("action: 'ReturnedGrid'");
    expect(traVe).not.toContain('SaveDeliveryOfReturn');
  });
});
