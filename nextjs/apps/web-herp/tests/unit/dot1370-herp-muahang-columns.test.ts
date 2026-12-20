import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RECEIPT_SHZT_LABELS, type ChungTuColumn } from '@/lib/chung-tu';
import {
  BILL_COLUMNS,
  BILL_PAY_COLUMNS,
  DELIVERY_COLUMNS,
  ORDER_COLUMNS,
  ORDER_DETAIL_COLUMNS,
  ORDER_TYPE_LABELS,
  PLAN_COLUMNS,
  PLAN_DETAIL_COLUMNS,
  PURCHASE_CGFS_LABELS,
  PURCHASE_COLUMNS,
  PURCHASE_DDLX_LABELS,
  PURCHASE_DDZT_LABELS,
  PURCHASE_DETAIL_COLUMNS,
  PURCHASE_SFHBSFW_LABELS,
  RETURNED_COLUMNS,
  RETURNED_DETAIL_COLUMNS,
  RETURNED_THDZT_LABELS,
} from '@/lib/mua-hang';

/**
 * dot-1370 (xếp chồng dot-1367): cột tường minh nhóm mua-hang Herp.
 * Key thật: PlanInfo/PlanDetail/OrderInfo/OrderDetailGroup theo SQL
 * CgPurchaseOrderDmnService/CgOrderDmnService; PurchaseGrid/
 * ReturnedGrid `select *` PurchaseEntity/ReturnedEntity; chi tiết
 * `cgmx.*`/`thmx.*` PurchaseDetailVO/PurchaseReturnDetailVO;
 * BillGrid OutputStructYY156, DeliveryGrid OutputStructYY153,
 * BillPayGrid PurchaseYY157VO do API dựng. Nhãn/hidden/formatter theo
 * colModel gốc PurchasingPlanQuery/PurchaseOrderQuery/Purchase Index/
 * ReIndex/Bill/Delivery/BillPay. tra-cuu (YyQuery 11 struct) từ
 * dot-1467 dùng cột động theo mã ở lib/mua-hang-yy.ts.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

// Tập key backend thật trả về (SQL select / entity select * / struct).
const VO: Record<string, string[]> = {
  plan: ['cgdh', 'rkbmCode', 'rkbmmc', 'auditState', 'remark', 'CreateTime', 'CreatorCode', 'CreatorName'],
  planDetail: ['wzmc', 'lbmc', 'sl', 'slStr', 'sjsl', 'sjslStr', 'zhyz', 'zxqds', 'unitId', 'unitName', 'gg', 'brand', 'sccj', 'jj', 'productId', 'pdId'],
  order: ['orderType', 'orderProcess', 'orderNo', 'remark', 'CreateTime', 'CreatorName', 'LastModifyTime', 'LastModifierName'],
  orderDetail: ['subOrderNo', 'cgdh', 'deptName', 'wzmc', 'slStr', 'gg', 'brand', 'jjStr', 'sccj', 'gysmc', 'remark', 'productId', 'fph'],
  purchase: ['cgId', 'OrganizeId', 'ddsj', 'czlx', 'yybm', 'psdbm', 'ddlx', 'ddbh', 'yyjhdh', 'zwdhrq', 'cgfs', 'xtbm', 'sfhbsfw', 'jls', 'ddzt', 'CreatorCode', 'CreateTime', 'LastModifyTime', 'LastModifierCode', 'zt'],
  purchaseDetail: ['productmc', 'cglxmc', 'dcpsbsmc', 'sfjjmc', 'psyqmc', 'qymc', 'cgmxId', 'cgId', 'OrganizeId', 'productCode', 'sxh', 'cglx', 'hctbdm', 'hcxfdm', 'yybddm', 'cgggxh', 'pssm', 'cgsl', 'cgdj', 'qybm', 'sfjj', 'psyq', 'dcpsbs', 'cwxx', 'bzsm', 'CreatorCode', 'CreateTime', 'LastModifyTime', 'LastModifierCode', 'zt'],
  returned: ['thId', 'OrganizeId', 'CZLX', 'YYBM', 'PSDBM', 'SJTHRQ', 'THDBH', 'CGFS', 'XTBM', 'SFHBSFW', 'DDBH', 'JLS', 'thdzt', 'CreatorCode', 'CreateTime', 'LastModifyTime', 'LastModifierCode', 'zt'],
  returnedDetail: ['productmc', 'cglxmc', 'thlxmc', 'psmxtmlxmc', 'qymc', 'thmxId', 'thId', 'OrganizeId', 'SXH', 'CGLX', 'THLX', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'CGGGXH', 'SCPH', 'SCRQ', 'YXRQ', 'PSMXTMLX', 'PSMXTM', 'THSL', 'THDJ', 'QYBM', 'THYY', 'CreatorCode', 'CreateTime', 'LastModifyTime', 'LastModifierCode', 'zt'],
  bill: ['FPBH', 'FPMXBH', 'FPDM', 'FPH', 'FPRQ', 'FPHSZJE', 'QYBM', 'YYBM', 'PSDBM', 'CGLX', 'FPBZ', 'SFWPSFP', 'WPSFPSM', 'SFCH', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'GGHXSM', 'GLMXBH', 'XSDDH', 'SCPH', 'SCRQ', 'YXEQ', 'SPSL', 'WSDJ', 'HSDJ', 'SL', 'SE', 'HSJE', 'PFJ', 'LSJ', 'ZCZH'],
  delivery: ['PSDBM', 'PSDBH', 'PSMXBH', 'PSDH', 'QYBM', 'PSMXTMLX', 'PSMXTM', 'DDMXBH', 'YYJHDH', 'SXH', 'CWXX', 'XSDDH', 'HCTBDM', 'HCXFDM', 'YYBDDM', 'PM', 'GG', 'XH', 'GGXHSM', 'DW', 'SCQY', 'SCPH', 'SCRQ', 'YXRQ', 'PSL'],
  // Chỉ field BillPayGrid thật gán (CGLX/FPBZ/FPMXTS trong VO không gán).
  billPay: ['ZFBZ', 'QYMC', 'FPBH', 'FPDM', 'FPH', 'FPRQ', 'FPHSZJE', 'QYBM', 'YYBM', 'PSDBM', 'FPZT'],
};

const SETS: Array<[string, ChungTuColumn[], string]> = [
  ['plan', PLAN_COLUMNS, 'plan'],
  ['planDetail', PLAN_DETAIL_COLUMNS, 'planDetail'],
  ['order', ORDER_COLUMNS, 'order'],
  ['orderDetail', ORDER_DETAIL_COLUMNS, 'orderDetail'],
  ['purchase', PURCHASE_COLUMNS, 'purchase'],
  ['purchaseDetail', PURCHASE_DETAIL_COLUMNS, 'purchaseDetail'],
  ['returned', RETURNED_COLUMNS, 'returned'],
  ['returnedDetail', RETURNED_DETAIL_COLUMNS, 'returnedDetail'],
  ['bill', BILL_COLUMNS, 'bill'],
  ['delivery', DELIVERY_COLUMNS, 'delivery'],
  ['billPay', BILL_PAY_COLUMNS, 'billPay'],
];

const DENIED = /organizeid|token|pwd|password|secret|credential/i;
// Nhãn trùng đúng colModel gốc YY (FPBH/FPH, PSDBH/PSDH) — whitelist.
const DUP_OK = new Set(['Số hóa đơn', 'Số phiếu giao hàng']);

describe('dot-1370 Herp mua-hang explicit columns', () => {
  it('mọi key cột thuộc VO/SQL/struct thật, không cột trống/bịa', () => {
    for (const [name, cols, vo] of SETS) {
      for (const c of cols) expect(VO[vo], `${name}.${c.key}`).toContain(c.key);
      expect(new Set(cols.map((c) => c.key)).size, name).toBe(cols.length);
    }
    // Bill/Delivery hiện đủ struct gốc; PSYSLX không có trong struct.
    expect(BILL_COLUMNS).toHaveLength(VO.bill.length);
    expect(DELIVERY_COLUMNS).toHaveLength(VO.delivery.length);
    expect(DELIVERY_COLUMNS.map((c) => c.key)).not.toContain('PSYSLX');
  });

  it('nhãn tiếng Việt, không fallback/raw key, không trùng ngoài whitelist gốc', () => {
    for (const [name, cols] of SETS) {
      const seen = new Map<string, number>();
      for (const c of cols) {
        expect(c.label, `${name}.${c.key}`).not.toBe('Trường dữ liệu');
        expect(c.label, `${name}.${c.key}`).not.toBe(c.key);
        expect(c.label.trim().length, `${name}.${c.key}`).toBeGreaterThan(0);
        seen.set(c.label, (seen.get(c.label) ?? 0) + 1);
      }
      for (const [label, n] of seen) {
        if (n > 1) expect(DUP_OK.has(label), `${name}: ${label} x${n}`).toBe(true);
      }
    }
  });

  it('không lộ OrganizeId/token/trường kỹ thuật/hidden gốc', () => {
    const hidden: Record<string, string[]> = {
      plan: ['rkbmCode', 'CreatorCode'],
      planDetail: ['productId', 'pdId', 'unitId'],
      order: ['orderProcess'],
      orderDetail: ['productId'],
      purchase: ['cgId', 'OrganizeId', 'czlx', 'yybm', 'CreatorCode', 'zt'],
      purchaseDetail: ['cgmxId', 'cgId', 'OrganizeId', 'productCode', 'CreatorCode', 'zt'],
      returned: ['thId', 'OrganizeId', 'CZLX', 'YYBM', 'PSDBM', 'CreatorCode', 'zt'],
      returnedDetail: ['thmxId', 'thId', 'OrganizeId', 'CreatorCode', 'zt'],
      billPay: ['QYBM', 'FPZT'],
    };
    for (const [name, cols] of SETS) {
      for (const c of cols) {
        expect(DENIED.test(c.key), `${name}.${c.key}`).toBe(false);
        expect(hidden[name] ?? [], `${name}.${c.key}`).not.toContain(c.key);
      }
    }
  });

  it('formatter enum đúng gốc, gắn đúng cột', () => {
    expect(ORDER_TYPE_LABELS).toEqual({ '0': 'Phiếu lưu tạm', '1': 'Phiếu chính thức', '2': 'Phiếu hủy' });
    expect(PURCHASE_DDLX_LABELS).toEqual({ '1': 'Đơn mua sắm tự thực hiện của bệnh viện', '2': 'Đơn mua sắm kho thuốc ủy thác' });
    expect(PURCHASE_DDZT_LABELS).toEqual({ '1': 'Đã lưu', '2': 'Đã truyền báo', '3': 'Đã nghiệm thu' });
    expect(PURCHASE_CGFS_LABELS).toEqual({ '1': 'Mua sắm ngoài hệ thống', '2': 'Mua sắm theo hệ thống' });
    expect(PURCHASE_SFHBSFW_LABELS).toEqual({ '0': 'Không', '1': 'Có' });
    expect(RETURNED_THDZT_LABELS).toEqual({ '0': 'Đã lưu', '1': 'Đã truyền báo', '2': 'Đã trả hàng' });
    const fmt = (cols: ChungTuColumn[], key: string) => cols.find((c) => c.key === key)?.format;
    expect(fmt(PLAN_COLUMNS, 'auditState')).toBe(RECEIPT_SHZT_LABELS);
    expect(fmt(ORDER_COLUMNS, 'orderType')).toBe(ORDER_TYPE_LABELS);
    expect(fmt(PURCHASE_COLUMNS, 'ddlx')).toBe(PURCHASE_DDLX_LABELS);
    expect(fmt(PURCHASE_COLUMNS, 'ddzt')).toBe(PURCHASE_DDZT_LABELS);
    expect(fmt(PURCHASE_COLUMNS, 'cgfs')).toBe(PURCHASE_CGFS_LABELS);
    // Bug gốc name 'cgfs' cho cột dịch vụ kèm — field thật sfhbsfw.
    expect(fmt(PURCHASE_COLUMNS, 'sfhbsfw')).toBe(PURCHASE_SFHBSFW_LABELS);
    expect(fmt(RETURNED_COLUMNS, 'CGFS')).toBe(PURCHASE_CGFS_LABELS);
    expect(fmt(RETURNED_COLUMNS, 'SFHBSFW')).toBe(PURCHASE_SFHBSFW_LABELS);
    expect(fmt(RETURNED_COLUMNS, 'thdzt')).toBe(RETURNED_THDZT_LABELS);
  });

  it('7 trang khai cột tường minh, giữ action/filter/detailParam/idField/rowActions', () => {
    const pages: Array<[string, string[]]> = [
      ['src/app/mua-hang/ke-hoach/page.tsx', ["action: 'PlanInfo'", 'columns: PLAN_COLUMNS', "detailAction: 'PlanDetail', detailParam: 'cgdh', detailColumns: PLAN_DETAIL_COLUMNS, idField: 'cgdh'", "action: 'SubmitPlan', params: { cgdh: 'cgdh' }", "action: 'CancelPlan', params: { cgdh: 'cgdh' }"]],
      ['src/app/mua-hang/don-hang/page.tsx', ["action: 'OrderInfo'", 'columns: ORDER_COLUMNS', "detailAction: 'OrderDetailGroup', detailParam: 'orderNo', idField: 'orderNo', detailColumns: ORDER_DETAIL_COLUMNS"]],
      ['src/app/mua-hang/page.tsx', ["action: 'PurchaseGrid'", 'columns: PURCHASE_COLUMNS', "detailAction: 'PurchaseDetailById', detailParam: 'cgId', detailColumns: PURCHASE_DETAIL_COLUMNS, idField: 'cgId'", "action: 'PurchaseDelete', params: { cgId: 'cgId' }"]],
      ['src/app/mua-hang/tra-hang/page.tsx', ["action: 'ReturnedGrid'", 'columns: RETURNED_COLUMNS', "detailAction: 'ReturnedDetailById', detailParam: 'thId', detailColumns: RETURNED_DETAIL_COLUMNS, idField: 'thId'", "action: 'ReturnedDelete', params: { thId: 'thId' }"]],
      ['src/app/mua-hang/hoa-don/page.tsx', ["action: 'BillGrid', paged: false, manualLoad: true, columns: BILL_COLUMNS"]],
      ['src/app/mua-hang/giao-hang/page.tsx', ["action: 'DeliveryGrid', paged: false, manualLoad: true, columns: DELIVERY_COLUMNS"]],
      ['src/app/mua-hang/thanh-toan/page.tsx', ["action: 'BillPayGrid', paged: false, manualLoad: true, columns: BILL_PAY_COLUMNS"]],
    ];
    for (const [path, needles] of pages) {
      const src = read(path);
      for (const n of needles) expect(src, `${path}: ${n}`).toContain(n);
    }
    // tra-cuu: YyQuery 11 struct khác nhau — cột động theo mã
    // (dot-1467, khóa riêng ở dot1467-herp-yy-dynamic.test.ts).
    const traCuu = read('src/app/mua-hang/tra-cuu/page.tsx');
    expect(traCuu).toContain('<YyQueryView />');
    expect(traCuu).not.toContain('columns:');
  });
});
