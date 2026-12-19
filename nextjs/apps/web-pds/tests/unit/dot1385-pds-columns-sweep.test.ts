import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1385: rà cột tường minh/auto-grid còn lại của web-pds (xếp chồng dot-1379).
 * Căn cứ gốc:
 * - SelectStockTotal -> MedicineStockQueryVO.Kcslstr (K hoa); kcslstr thường
 *   chỉ đúng ở MedicineStockQueryDetailVO (SelectStockDetail).
 * - ffzt = EnumSLDDeliveryStatus (EnumDB.cs): 0 Chưa phát, 1 Đã phát một
 *   phần, 2 Đã phát hết, 3 Đã kết thúc (Abandon) — formatter ApplyDelivery/
 *   ApplyBill Query gốc; nhãn cũ don-hang '2 Đã phát/3 Đã trả' là sai họ fybz.
 * - ddzt formatter Purchase/Index.cshtml gốc: 1 Đã lưu, 2 Đã gửi báo cáo,
 *   3 Đã nghiệm thu; cgId hidden:true trong colModel gốc.
 * - fpzt comment PurchaseBillEntity/PurchaseBillRepo: 0 Chưa nhập kho,
 *   1 Đã nhập kho. typelevel formatter AntibioticTypeQuery gốc: 1/2 =
 *   Phân loại cấp 1/2; parentId/Id hidden:true gốc.
 * - Panel đọc qua StockActionPanel trước đây đổ JSON.stringify(data) thô
 *   (lộ OrganizeId/CreatorCode/khóa kỹ thuật): nay khai resultColumns theo
 *   VO/SQL/colModel gốc (YpdlDTO dlcode/dlmc; MedicineClassificationVO;
 *   DrugStockInfoVEntity SQL GetDrugAndStock; anonymous {yfbmCode,yfbmmc}
 *   GetYfbmList; MedicineStockQueryDetailVO + colModel StockQuery gốc;
 *   DepartmentMedicineStockUnitVO; InventoryDateDropDownVO pdId/pdsj).
 * Không đổi payload/filter/rowKey/edit-delete key.
 */
const repoRoot = join(process.cwd(), '..', '..', '..');
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');
const INFRA = 'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure';
const FFZT =
  "labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát hết', '3': 'Đã kết thúc' }";
const sliceFrom = (src: string, marker: string, endMarker: string) => {
  const i = src.indexOf(marker);
  expect(i, marker).toBeGreaterThanOrEqual(0);
  const rest = src.slice(i);
  const next = rest.indexOf(endMarker, 1);
  return next === -1 ? rest : rest.slice(0, next);
};

describe('dot-1385 PDS columns sweep', () => {
  it('duoc-khoa SelectStockTotal dùng Kcslstr (K hoa) như VO; chi tiết lô giữ kcslstr thường', () => {
    const vo = readRepo(`${INFRA}/ValueObjects/PharmacyDrugStorage/MedicineStockQueryVO.cs`);
    expect(vo).toContain('public string Kcslstr { get; set; }');
    const detailVo = readRepo(
      `${INFRA}/ValueObjects/PharmacyDrugStorage/MedicineStockQueryDetailVO.cs`,
    );
    expect(detailVo).toContain('public string kcslstr { get; set; }');
    const page = readApp('src/app/duoc-khoa/page.tsx');
    const total = sliceFrom(page, '/api/PharmacyDrugStorage/SelectStockTotal', '<StockActionPanel');
    expect(total).toContain("{ key: 'Kcslstr', header: 'Tồn', align: 'right' }");
    expect(total).not.toContain("'kcslstr'");
    expect(total).toContain("rowKey: 'ypCode'");
    const detail = sliceFrom(page, "endpoint: '/api/PharmacyDrugStorage/SelectStockDetail'", '</Shell>');
    expect(detail).toContain("{ key: 'kcslstr', header: 'Số lượng tồn kho', align: 'right' }");
    expect(detail).not.toContain("'Kcslstr'");
  });

  it('ffzt đủ nhãn EnumSLDDeliveryStatus ở 4 trang, don-hang bỏ nhãn sai Đã trả', () => {
    const enumDb = readRepo(`${INFRA}/Enum/EnumDB.cs`);
    for (const d of ['Chưa phát', 'Đã phát một phần', 'Đã phát hết', 'Đã kết thúc']) {
      expect(enumDb).toContain(`[Description("${d}")]`);
    }
    // dot-1622: cột cap-phat-khoa theo formatter ApplyDelivery
    // 'Đã phát toàn bộ'. dot-1630: cột chuyen-kho theo formatter
    // Warehousing 'Chưa nhập kho/...'. dot-1680: cột linh-thuoc theo
    // formatter RequisitionSearchIndex 'Đã phát toàn bộ' (dropdown lọc
    // vẫn Description 'Đã phát hết'); don-hang giữ enum (ApplyOutStock
    // formatter GetDescription).
    expect(readApp('src/app/cap-phat-khoa/page.tsx')).toContain(
      "{ key: 'ffzt', header: 'Trạng thái phát thuốc', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } }",
    );
    expect(readApp('src/app/chuyen-kho/page.tsx')).toContain(
      "{ key: 'ffzt', header: 'Trạng thái phát thuốc', align: 'center', labels: { '0': 'Chưa nhập kho', '1': 'Nhập kho một phần', '2': 'Đã nhập kho', '3': 'Đã kết thúc' } }",
    );
    expect(readApp('src/app/linh-thuoc/page.tsx')).toContain(
      "{ key: 'ffzt', header: 'Trạng thái phát thuốc', align: 'center', labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' } }",
    );
    expect(readApp('src/app/linh-thuoc/page.tsx')).toContain("rowKey: 'sldId'");
    const donHang = readApp('src/app/don-hang/page.tsx');
    expect(donHang).toContain(`{ key: 'ffzt', header: 'Trạng thái phát thuốc', align: 'center', ${FFZT} }`);
    expect(donHang).toContain("rowKey: 'sldId'");
    expect(readApp('src/app/don-hang/page.tsx')).not.toContain("'3': 'Đã trả'");
  });

  it('mua-thuoc: ddzt/fpzt nhãn gốc, bỏ cột cgId (hidden gốc) nhưng giữ rowKey cgId', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    const purchase = sliceFrom(page, '/api/Purchase/GetPurchaseGridJson', '<ParityPanel');
    expect(purchase).not.toContain("{ key: 'cgId'");
    expect(purchase).toContain("rowKey: 'cgId'");
    expect(purchase).toContain(
      "labels: { '1': 'Đã lưu', '2': 'Đã gửi báo cáo', '3': 'Đã nghiệm thu' }",
    );
    // dot-1460 fix-forward dot-1443: ddzt 0 = mọi trạng thái (repo chỉ
    // bỏ lọc khi ddzt==0; -1 cũ lọc ddzt=-1 nên bảng luôn trống).
    // dot-1622: kssj/jssj thành filter date sửa được (mặc định 2020-2030).
    expect(purchase).toContain('listParams: { ddzt: 0 }');
    expect(purchase).toContain("{ name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: '2020-01-01' }");
    const bill = sliceFrom(page, '/api/Purchase/GetBillStoreGridJson', '<StockActionPanel');
    expect(bill).toContain(
      "{ key: 'fpzt', header: 'Trạng thái nhập kho', align: 'center', labels: { '0': 'Chưa nhập kho', '1': 'Đã nhập kho' } }",
    );
    expect(bill).toContain("rowKey: 'fph'");
  });

  it('khang-sinh: typelevel nhãn gốc, bỏ cột parentId (hidden gốc), form/edit-delete key giữ nguyên', () => {
    const page = readApp('src/app/khang-sinh/page.tsx');
    const columns = sliceFrom(page, 'columns: [', 'rowKey:');
    expect(columns).toContain(
      "{ key: 'typelevel', header: 'Cấp phân loại', align: 'center', labels: { '1': 'Phân loại cấp 1', '2': 'Phân loại cấp 2' } }",
    );
    expect(columns).not.toContain("'parentId'");
    expect(page).toContain("rowKey: 'Id'");
    // dot-1694: parentId form là dropdown cấp 1 thật, không nhập mã tay.
    expect(page).toContain("{ name: 'parentId', label: 'Cấp trên (cho cấp 2)', type: 'select', optionsEndpoint: '/api/AntibioticType/SelectGridList', optionsParams: { typelevel: '1' }, idField: 'Id', textField: 'typeName' }");
    expect(page).toContain("keyParam: 'Id', keyField: 'Id'");
    expect(page).toContain("deleteEndpoint: '/api/AntibioticType/DeleteData'");
  });

  it('StockActionPanel không còn đổ JSON thô; resultColumns chỉ hiện cột khai', () => {
    const panel = readApp('src/components/StockActionPanel.tsx');
    expect(panel).not.toContain('JSON.stringify(json.data)');
    expect(panel).toContain('resultColumns?: StockResultColumn[]');
    expect(panel).toContain('config.resultColumns!.map((c) => {');
    expect(panel).toContain('const v = row[c.key];');
    expect(panel).not.toContain('Object.keys(row)');
    expect(panel).not.toContain('Object.entries(row)');
  });

  it('6 panel đọc + StartInventory khai resultColumns đúng field VO/SQL, không cột kỹ thuật', () => {
    const cases: [string, string, string[], string[]][] = [
      [
        'src/app/bao-cao/page.tsx',
        "endpoint: '/api/ReportManage/GetDlList'",
        ["{ key: 'dlcode', header: 'Mã đại loại' }", "{ key: 'dlmc', header: 'Tên đại loại' }"],
        ['OrganizeId', 'CreatorCode'],
      ],
      [
        'src/app/bao-cao/page.tsx',
        "endpoint: '/api/ReportManage/GetMedicineClassification'",
        ["{ key: 'ypflCode'", "{ key: 'ypflmc'", "{ key: 'py'", "{ key: 'bz'", "{ key: 'zt'"],
        ['ypflId', 'CreatorCode', 'LastModifierCode'],
      ],
      [
        'src/app/chuyen-kho/page.tsx',
        "endpoint: '/api/OutOrInStored/DrugStockSearch'",
        ["{ key: 'ypdm'", "{ key: 'ypmc'", "{ key: 'kykc'", "{ key: 'slStr'", "{ key: 'sccj'"],
        ['zhyz', 'gjybdm', 'OrganizeId'],
      ],
      [
        'src/app/chuyen-kho/page.tsx',
        "endpoint: '/api/OutOrInStored/GetYfbmList'",
        ["{ key: 'yfbmCode'", "{ key: 'yfbmmc'"],
        ['OrganizeId'],
      ],
      [
        'src/app/duoc-khoa/page.tsx',
        "endpoint: '/api/PharmacyDrugStorage/SelectStockDetail'",
        ["{ key: 'deptName'", "{ key: 'djslstr'", "{ key: 'ph'", "{ key: 'pc'", "{ key: 'yxq'", "{ key: 'kzbz'"],
        ['ypkw', 'zhyz', 'OrganizeId'],
      ],
      [
        'src/app/ton-kho/page.tsx',
        "endpoint: '/api/Pharmacy/GetYpKcslAndYpdw'",
        ["{ key: 'kcslandDw'", "{ key: 'kcsl'", "{ key: 'dw'", "{ key: 'fybmdw'"],
        ['fybmzhyz', 'bbmzhyz', 'OrganizeId'],
      ],
      [
        'src/app/kiem-ke/page.tsx',
        "endpoint: '/api/PharmacyDrugStorage/StartInventory'",
        ["{ key: 'pdId', header: 'Mã đợt kiểm kê' }", "{ key: 'pdsj', header: 'Thời gian kiểm kê' }"],
        ['OrganizeId'],
      ],
    ];
    for (const [rel, endpoint, must, mustNot] of cases) {
      const src = readApp(rel);
      const seg = sliceFrom(src, endpoint, '<StockActionPanel');
      expect(seg, endpoint).toContain('resultColumns: [');
      for (const m of must) expect(seg, `${endpoint} ${m}`).toContain(m);
      const cols = sliceFrom(seg, 'resultColumns: [', 'resultEmptyText');
      for (const m of mustNot) expect(cols, `${endpoint} !${m}`).not.toContain(m);
    }
  });

  it('payload/filter panel đọc giữ nguyên (fields không đổi)', () => {
    const chuyen = readApp('src/app/chuyen-kho/page.tsx');
    expect(chuyen).toContain("{ name: 'keyword', label: 'Từ khóa thuốc', required: true }");
    // dot-1487: kho đích động theo phiên, không mặc định demo (phải tự chọn).
    expect(chuyen).toContain("{ name: 'yfbmCode', label: 'Kho đích', type: 'select', required: true, ...YFBM_OPTIONS }");
    const ton = readApp('src/app/ton-kho/page.tsx');
    expect(ton).toContain("{ name: 'ypCode', label: 'Mã thuốc', required: true }");
    expect(ton).toContain("{ name: 'fybm', label: 'Mã dược' }");
    const bao = readApp('src/app/bao-cao/page.tsx');
    expect(bao).toContain("endpoint: '/api/ReportManage/GetDlList', fields: []");
    expect(bao).toContain("endpoint: '/api/ReportManage/GetMedicineClassification', fields: []");
  });
});
