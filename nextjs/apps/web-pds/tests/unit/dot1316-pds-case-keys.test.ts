import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1316 (W160 scan pds-case-key-scan.md): serializer PDS.API giữ nguyên
 * tên property C# (Newtonsoft, không camelCase), ParityPanel tra row[key]
 * exact — key sai case/tên là cột hiện "—". Khóa 19 occurrence sai mới
 * + bao-cao kcsl->Kcslstr cùng họ dot-1304, theo từng panel/VO:
 * - SelectStockTotal -> MedicineStockQueryVO: Kcslstr, rowKey ypCode
 *   (dot-1603: cột dw bỏ vì SQL SelectStockTotal không select dw,
 *   thay gg/deptName có thật; VO có dw nhưng luôn null).
 *   (không ypdw/cfh; cfh chỉ đúng ở panel GetDrugDeliveryList cùng trang).
 * - DrugStorage/RequestInfo + OutOrInStored/RequestInfo ->
 *   SysMedicineReInfoVO {sldId,Sldh,Slbm,Ckbm,yfbmmc,ffzt,CreateTime};
 *   yfbmmc = tên bộ phận lĩnh (SQL join yfbmCode=Slbm), kho xuất chỉ có
 *   mã Ckbm (VO không có tên) nên header ghi "Mã ...".
 * - SelectInventoryInfoList -> InventoryInfoVO: llsl (lý thuyết/sổ sách),
 *   sjsl (thực tế/kiểm kê); không kcsl/pdsl.
 * - SelectMedicineAdjustPriceHistoryInfoList -> AdjustPriceHistoryInfoVO:
 *   ypcode (thường hết) + tzsj (thời gian điều chỉnh); panel duyệt phía
 *   trên (AdjustPriceMedicineInfoVO) vẫn ypCode — hai VO khác case.
 * - Purchase/GetPurchaseGridJson -> PurchaseVo.gysName;
 *   GetBillStoreGridJson -> PurchaseBillEntity không có field NCC nào
 *   nên bỏ cột Nhà cung cấp (không bịa field).
 * - ExpiredDrugsQuery -> DrugStockInfoVEntity không có kcId (kcId chỉ ở
 *   DrugExpiredInfoVEntity của thuoc-sap-het-han): rowKey ypdm.
 * - GetDirectDeliveryDrugsList -> DrugStockInfoVEntity.ypdm (không ypCode).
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

describe('dot-1316 PDS case-sensitive keys theo panel', () => {
  it('bao-cao SelectStockTotal: Kcslstr/gg/deptName/rowKey ypCode; panel phát thuốc giữ cfh', () => {
    const page = read('src/app/bao-cao/page.tsx');
    const stock = panel(page, '/api/PharmacyDrugStorage/SelectStockTotal');
    expect(stock).toContain("{ key: 'Kcslstr', header: 'Tồn kho'");
    expect(stock).toContain("{ key: 'gg', header: 'Quy cách' }");
    expect(stock).toContain("{ key: 'deptName', header: 'Kho / bộ phận' }");
    expect(stock).not.toContain("{ key: 'dw'");
    expect(stock).toContain("rowKey: 'ypCode'");
    expect(stock).not.toContain("'kcsl'");
    expect(stock).not.toContain("'ypdw'");
    expect(stock).not.toContain("rowKey: 'cfh'");
    const delivery = panel(page, '/api/ReportManage/GetDrugDeliveryList');
    expect(delivery).toContain("rowKey: 'cfh'");
  });

  it.each([
    ['src/app/cap-phat-khoa/page.tsx', '/api/DrugStorage/RequestInfo', 'Mã kho xuất'],
    ['src/app/chuyen-kho/page.tsx', '/api/OutOrInStored/RequestInfo', 'Mã bộ phận xuất'],
  ])('%s SysMedicineReInfoVO: Sldh/yfbmmc/Ckbm', (file, endpoint, ckHeader) => {
    const p = panel(read(file), endpoint);
    expect(p).toContain("{ key: 'Sldh'");
    expect(p).toContain("{ key: 'yfbmmc'");
    expect(p).toContain(`{ key: 'Ckbm', header: '${ckHeader}' }`);
    // dot-1990: cột là Sldh; 'sldh' thường chỉ là searchParam API
    // (dot-1622 filter gốc, SQL LIKE sldh) nên khóa theo key cột.
    expect(p).not.toContain("{ key: 'sldh'");
    expect(p).toContain("searchParam: 'sldh'");
    expect(p).not.toContain("'slbmmc'");
    expect(p).not.toContain("'ckbmmc'");
  });

  it('kiem-ke InventoryInfoVO: llsl/sjsl, không kcsl/pdsl', () => {
    const p = panel(read('src/app/kiem-ke/page.tsx'), '/api/PharmacyDrugStorage/SelectInventoryInfoList');
    expect(p).toContain("{ key: 'llsl', header: 'Số lý thuyết'");
    expect(p).toContain("{ key: 'sjslstr', header: 'Số thực tế'");
    expect(p).not.toContain("{ key: 'kcsl'");
    expect(p).not.toContain("{ key: 'pdsl'");
  });

  it('duyet-gia lịch sử AdjustPriceHistoryInfoVO: ypcode/tzsj; panel duyệt giữ ypCode', () => {
    const page = read('src/app/duyet-gia/page.tsx');
    const history = panel(page, '/api/DrugStorage/SelectMedicineAdjustPriceHistoryInfoList');
    expect(history).toContain("{ key: 'ypcode', header: 'Mã thuốc' }");
    expect(history).toContain("{ key: 'tzsj', header: 'Thời gian điều chỉnh' }");
    expect(history).toContain("rowKey: 'ypcode'");
    expect(history).not.toContain("'ypCode'");
    expect(history).not.toContain("'CreateTime'");
    const approval = panel(page, '/api/DrugStorage/SelectMedicineAdjustPriceApprovalInfoList');
    expect(approval).toContain("{ key: 'ypCode', header: 'Mã thuốc' }");
    expect(approval).toContain("rowKey: 'ypCode'");
  });

  it('mua-thuoc: PurchaseVo gysName; hóa đơn bỏ cột NCC (entity không có field)', () => {
    const page = read('src/app/mua-thuoc/page.tsx');
    const purchase = panel(page, '/api/Purchase/GetPurchaseGridJson');
    expect(purchase).toContain("{ key: 'gysName', header: 'Nhà cung cấp' }");
    expect(purchase).not.toContain("'gysmc'");
    const bill = panel(page, '/api/Purchase/GetBillStoreGridJson');
    expect(bill).not.toContain('Nhà cung cấp');
    expect(bill).not.toContain("'gysmc'");
    expect(bill).not.toContain("'gysName'");
  });

  it.each(['src/app/thuoc-qua-han/page.tsx', 'src/app/page.tsx'])(
    '%s ExpiredDrugsQuery rowKey ypdm, không kcId',
    (file) => {
      const p = panel(read(file), '/api/DrugStockSearch/ExpiredDrugsQuery');
      expect(p).toContain("rowKey: 'ypdm'");
      expect(p).not.toContain("rowKey: 'kcId'");
    },
  );

  it('thuoc-sap-het-han giữ rowKey kcId (DrugExpiredInfoVEntity có kcId)', () => {
    const p = panel(read('src/app/thuoc-sap-het-han/page.tsx'), '/api/DrugStockSearch/GetStockExpiredSearchByPage');
    expect(p).toContain("rowKey: 'kcId'");
  });

  it('xuat-kho DrugStockInfoVEntity: key+rowKey ypdm, không ypCode', () => {
    const p = panel(read('src/app/xuat-kho/page.tsx'), '/api/DrugStorage/GetDirectDeliveryDrugsList');
    expect(p).toContain("{ key: 'ypdm', header: 'Mã thuốc' }");
    expect(p).toContain("rowKey: 'ypdm'");
    expect(p).not.toContain("'ypCode'");
  });
});
