import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1622 (stacked dot-1612): residual chắc chắn web-pds.
 * - rkbm xuat-kho: gốc DirectDeliveryBatch GetTargetDept chỉ nạp nhà
 *   thuốc cấp dưới kho hiện tại (GetTheLowerYfbmCodeList, SQL
 *   xt_yp_fypz ykCode=@yfbmCode, LIKE keyword — keyword null thì
 *   '%'+null+'%' = null nên phải gửi ''); trước đây rkbm dùng
 *   YFBM_OPTIONS (kho user, gồm kho hiện tại). Nay filter + field phụ
 *   thuộc yfbmCode; fyfs select GetCrkfs crkbz=1 như bindSelect gốc
 *   thay nhập tay mã.
 * - keyword xuat-kho/mua-thuoc đã ẩn ô tìm chết ở dot-1612; residual
 *   mua-thuoc: kssj/jssj gốc là ô ngày sửa được (hardcode trước đây)
 *   -> filter date; panel hóa đơn thiếu fpzt (SQL chỉ bỏ lọc khi
 *   fpzt='9', gốc BillView gửi fpzt:"9") -> trống luôn, nay gửi '9'.
 * - cap-phat-khoa filters: gốc ApplyDelivery sldh/slbm/ngày/ffzt,
 *   trước đây hardcode listParams -> filter thật (ParityFilter thêm
 *   type text/date, endOfDay cho txtEndDate vì SQL <= @endTime).
 * Không đụng token #106, Shell, HO71, backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1622 PDS residual rkbm lower / mua-thuoc fpzt+ngày / cap-phat-khoa filters', () => {
  it('xuat-kho rkbm lower-list phụ thuộc yfbmCode, fyfs select GetCrkfs', () => {
    const page = readApp('src/app/xuat-kho/page.tsx');
    expect(page).toContain(
      "{ name: 'rkbm', label: 'Nhà thuốc đích', optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList', optionsParams: { keyword: '' }, optionsParamsFromFilter: { yfbmCode: 'yfbmCode' }",
    );
    expect(page).toContain(
      "{ name: 'rkbm', label: 'Nhà thuốc đích', type: 'select', required: true, optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList', optionsParams: { keyword: '' }, optionsParamsFromField: { yfbmCode: 'yfbmCode' }",
    );
    expect(page).not.toContain("label: 'Nhận'");
    expect(page).toContain(
      "{ name: 'fyfs', label: 'Cách phát thuốc', type: 'select', required: true, optionsEndpoint: '/api/DrugStorage/GetCrkfs', optionsParams: { crkbz: '1' }, idField: 'crkfsCode', textField: 'crkfsmc'",
    );
    expect(page).toContain('hideSearch: true,');
  });

  it('panel hỗ trợ options phụ thuộc + filter text/date/endOfDay', () => {
    const parity = readApp('src/components/ParityPanel.tsx');
    expect(parity).toContain("type?: 'select' | 'text' | 'date';");
    expect(parity).toContain('optionsParamsFromFilter?: Record<string, string>;');
    expect(parity).toContain('endOfDay?: boolean;');
    expect(parity).toContain('`${value} 23:59:59`');
    expect(parity).toContain(
      'dynamicFilters.filter((f) => f.optionsParamsFromFilter).map(loadOptions)',
    );
    const stock = readApp('src/components/StockActionPanel.tsx');
    expect(stock).toContain('optionsParamsFromField?: Record<string, string>;');
    expect(stock).toContain('emptyOptionsLabel?: string;');
    expect(stock).toContain(
      'dynamic.filter((f) => f.optionsParamsFromField).map(loadOptions)',
    );
  });

  it('cap-phat-khoa filter gốc ApplyDelivery thay listParams hardcode', () => {
    const page = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(page).not.toContain("listParams: { txtStartDate:");
    expect(page).toContain(
      "{ name: 'slbm', label: 'Khoa lĩnh (mã)', type: 'text', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' }",
    );
    // dot-1630: mặc định ngày -31..hôm nay clearable + ffzt '0' gốc.
    expect(page).toContain("{ name: 'txtStartDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true }");
    expect(page).toContain(
      "{ name: 'txtEndDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endDate, clearable: true }",
    );
    expect(page).toContain(
      "{ name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '0', options: [",
    );
    expect(page).toContain("{ value: '-1', label: 'Tất cả' }");
    expect(page).toContain("'2': 'Đã phát toàn bộ'");
    expect(page).toContain("searchPlaceholder: 'Số đơn lĩnh', searchParam: 'sldh'");
  });

  it('mua-thuoc kssj/jssj filter date + hóa đơn fpzt 9', () => {
    const page = readApp('src/app/mua-thuoc/page.tsx');
    expect(page).toContain('hideSearch: true,');
    expect(page).toContain('listParams: { ddzt: 0 }');
    expect(page).toContain("listParams: { fpzt: '9' }");
    expect(
      page.match(/\{ name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: '2020-01-01' \}/g),
    ).toHaveLength(2);
    expect(
      page.match(/\{ name: 'jssj', label: 'Đến', type: 'date', defaultValue: '2030-01-01' \}/g),
    ).toHaveLength(2);
  });

  it('bằng chứng gốc + backend/SQL', () => {
    const direct = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/DirectDeliveryBatch.cshtml',
    );
    expect(direct).toContain('url: "/DrugStorage/GetTheLowerYfbmCodeList"');
    expect(direct).toContain('url: "/DrugStorage/GetCrkfs?crkbz=1"');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain('AND A.ykCode=@yfbmCode');
    expect(svc).toContain("B.yfbmCode LIKE '%'+@keyword+'%'");
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs',
    );
    expect(api).toContain(
      'GetTheLowerYfbmCodeList(req.keyword, req.yfbmCode, req.OrganizeId)',
    );
    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/ApplyDelivery.cshtml',
    );
    expect(apply).toContain('id="slbm"');
    expect(apply).toContain('id="txtStartDate"');
    expect(apply).toContain('EnumSLDDeliveryStatus.None.ToDescSelectList');
    expect(apply).toContain('return "Đã phát toàn bộ";');
    const bill = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/BillView.cshtml',
    );
    expect(bill).toContain('fpzt:"9"');
    const billRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Purchase/PurchaseBillRepo.cs',
    );
    expect(billRepo).toContain('if (fpzt != "9")');
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/DrugStorage/GetTheLowerYfbmCodeList' }");
    expect(allow).toContain("{ path: '/api/DrugStorage/GetCrkfs' }");
  });
});
