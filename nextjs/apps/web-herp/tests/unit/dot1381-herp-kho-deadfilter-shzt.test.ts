import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RECEIPT_SHZT_LABELS } from '@/lib/chung-tu';
import { wrapHerpParamPayload } from '@/lib/herp-actions';
import {
  PRICE_ADJUSTMENT_COLUMNS,
  PRICE_ADJUSTMENT_SHZT_LABELS,
  PRICE_ADJUSTMENT_ZT_LABELS,
} from '@/lib/dieu-chinh-gia';

/**
 * dot-1381 (xếp chồng dot-1370): (1) gỡ ô lọc chết keyWord/warehouseId
 * ở kho/xuat-truc-tiep; (2) nhãn shzt điều chỉnh giá.
 * Căn cứ gốc (1): ReceiptMainRequest.param = CrkdjSearchParamDTO chỉ có
 * shzt/kssj/jssj/fph/organizeId/pdh/djlx/deliveryNo; Query.cshtml gốc
 * lọc đúng tập đó (không keyWord); warehouseId trong
 * KfCrkdjDmnService.GetCrkdjMainList là kho hiện tại phía server
 * (HerpController.ReceiptMain truyền CurrentKfId()), không phải tham
 * số client — BFF herp-bff cũng chỉ bọc shzt/kssj/jssj/fph/pdh/djlx/
 * deliveryNo vào param nên 2 ô cũ không lọc được gì. Thay kssj/jssj
 * thật như kho/nhap-kho|xuat-kho, giữ djlx mặc định 3 (dot-1362).
 * Căn cứ gốc (2): PriceApprovalList -> GetPriceAdjustmentList ->
 * VPriceAdjustmentInfoEntity; formatter shzt PriceAdjustmentApproval
 * .cshtml switch EnumTjShzt trả GetDescription() — khác EnumAuditState
 * chứng từ (dot-1367) nên map opt-in theo cột, không toàn cục.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

describe('dot-1381 Herp kho dead filter + dieu-chinh-gia shzt', () => {
  it('xuat-truc-tiep: không còn searchField keyWord/warehouseId, có kssj/jssj/djlx=3 thật', () => {
    const src = read('src/app/kho/xuat-truc-tiep/page.tsx');
    const searchLine = src.split('\n').find((l) => l.includes('searchFields:')) ?? '';
    expect(searchLine).not.toContain("name: 'keyWord'");
    expect(searchLine).not.toContain("name: 'warehouseId'");
    // dot-1658: kssj/jssj mặc định hôm nay như Query gốc.
    expect(searchLine).toContain("{ name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: today }");
    expect(searchLine).toContain("{ name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }");
    expect(searchLine).toContain(
      "{ name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '3', options: RECEIPT_DJLX_OPTIONS }",
    );
    expect(src).toContain("action: 'ReceiptMain'");
    expect(src).toContain("fixedParams: { from: 'query' }");
    expect(src).toContain('columns: KHO_XUAT_TRUC_TIEP_COLUMNS');
  });

  it('BFF ReceiptMain bọc kssj/jssj/djlx vào param, không bọc keyWord/warehouseId', () => {
    // dot-1658: wrap ở HERP_PARAM_WRAP (herp-actions), BFF gọi helper;
    // khóa hành vi thật: đủ 7 khóa DTO vào param (jssj cuối ngày),
    // keyWord/warehouseId phẳng không bị bọc/không vào param.
    expect(read('src/lib/herp-bff.ts')).toContain('wrapHerpParamPayload(action, payload);');
    const payload: Record<string, unknown> = {
      shzt: '0', kssj: '2026-12-19', jssj: '2026-12-19', fph: 'HD1',
      pdh: 'P1', djlx: '3', deliveryNo: 'D1', keyWord: 'x', warehouseId: 'K1',
    };
    wrapHerpParamPayload('ReceiptMain', payload);
    expect(payload).toEqual({
      keyWord: 'x', warehouseId: 'K1',
      param: {
        shzt: '0', kssj: '2026-12-19', jssj: '2026-12-19T23:59:59',
        fph: 'HD1', pdh: 'P1', djlx: '3', deliveryNo: 'D1',
      },
    });
  });

  it('map shzt điều chỉnh giá = EnumTjShzt Description, khác map chứng từ', () => {
    expect(PRICE_ADJUSTMENT_SHZT_LABELS).toEqual({
      '0': 'Chưa duyệt',
      '1': 'Đã duyệt',
      '2': 'Đã từ chối',
      '3': 'Đã thu hồi',
    });
    // Không mượn nhãn EnumAuditState: 0/2/3 khác, không có 4 Lưu tạm.
    expect(PRICE_ADJUSTMENT_SHZT_LABELS['0']).not.toBe(RECEIPT_SHZT_LABELS['0']);
    expect(PRICE_ADJUSTMENT_SHZT_LABELS['2']).not.toBe(RECEIPT_SHZT_LABELS['2']);
    expect(PRICE_ADJUSTMENT_SHZT_LABELS['3']).not.toBe(RECEIPT_SHZT_LABELS['3']);
    expect(PRICE_ADJUSTMENT_SHZT_LABELS['4']).toBeUndefined();
    expect(PRICE_ADJUSTMENT_ZT_LABELS).toEqual({
      '0': 'Không hiệu lực',
      '1': 'Hiệu lực',
    });
  });

  it('cột điều chỉnh giá = colModel gốc visible, key ∈ SQL GetPriceAdjustmentList', () => {
    expect(PRICE_ADJUSTMENT_COLUMNS.map((c) => c.key)).toEqual([
      'shzt', 'lbmc', 'wzmc', 'gg', 'ylsj', 'lsj', 'dwmc', 'zhyz',
      'tzwj', 'zxsj', 'supplierName', 'tzsj', 'zt',
    ]);
    const sqlKeys = new Set([
      'wztjId', 'shzt', 'zxbz', 'lbmc', 'wzmc', 'gg', 'lsj', 'ylsj',
      'zhyz', 'dwmc', 'supplierName', 'zt', 'tzwj', 'tzsj', 'zxsj', 'Isgq',
    ]);
    for (const c of PRICE_ADJUSTMENT_COLUMNS) {
      expect(sqlKeys.has(c.key), c.key).toBe(true);
      expect(c.label.trim().length, c.key).toBeGreaterThan(0);
      expect(c.label, c.key).not.toBe(c.key);
    }
    // Hidden gốc / không có trong SQL không hiện.
    for (const hidden of ['wztjId', 'zxbz', 'Isgq', 'productId', 'CreatorCode']) {
      expect(PRICE_ADJUSTMENT_COLUMNS.map((c) => c.key)).not.toContain(hidden);
    }
    // Format opt-in đúng cột: shzt map điều chỉnh giá, zt map Enumzt,
    // cột còn lại không format (hiển thị như cũ, không map toàn cục).
    expect(PRICE_ADJUSTMENT_COLUMNS.find((c) => c.key === 'shzt')?.format)
      .toBe(PRICE_ADJUSTMENT_SHZT_LABELS);
    expect(PRICE_ADJUSTMENT_COLUMNS.find((c) => c.key === 'zt')?.format)
      .toBe(PRICE_ADJUSTMENT_ZT_LABELS);
    for (const c of PRICE_ADJUSTMENT_COLUMNS) {
      if (c.key !== 'shzt' && c.key !== 'zt') expect(c.format, c.key).toBeUndefined();
    }
  });

  it('trang dieu-chinh-gia nối cột, giữ action/filter/rowActions mã số', () => {
    const src = read('src/app/dieu-chinh-gia/page.tsx');
    expect(src).toContain("import { PRICE_ADJUSTMENT_COLUMNS } from '@/lib/dieu-chinh-gia';");
    expect(src).toContain('columns: PRICE_ADJUSTMENT_COLUMNS');
    expect(src).toContain("action: 'PriceApprovalList'");
    expect(src).toContain("{ name: 'inputCode', label: 'Mã tra nhanh' }");
    expect(src).toContain("{ value: '0', label: 'Chưa duyệt' }");
    expect(src).toContain("{ value: '3', label: 'Đã thu hồi' }");
    expect(src).toContain("action: 'PriceApproval'");
    expect(src).toContain("operationType: '=1'");
    expect(src).toContain("action: 'PriceExecute'");
    // Lib không import map chứng từ (tránh sai nhãn chéo shzt).
    const lib = read('src/lib/dieu-chinh-gia.ts');
    expect(lib).not.toMatch(/import \{[^}]*RECEIPT_SHZT_LABELS/);
  });
});
