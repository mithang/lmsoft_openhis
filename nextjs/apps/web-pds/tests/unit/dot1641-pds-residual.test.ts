import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1641 (stacked dot-1630): residual chắc chắn web-pds — filter gốc
 * bị hardcode listParams còn sót sau dot-1622/1630.
 * - don-hang ApplyOutStock: startTime hôm nay-1 tháng, endTime hôm
 *   nay+1 giờ, ffzt dropdown Tất cả/0..3 không chọn sẵn (JS gửi -1).
 *   Trước đây listParams ffzt=-1 + ngày 2020-2030.
 * - duyet-mua-thuoc PurchaseApproval: kssj ngày 01 tháng này, jssj hôm
 *   nay. Trước đây listParams 2020-2030. SQL tự cộng ' 23:59:59' vào
 *   jssj nên filter jssj không endOfDay.
 * - duyet-gia lịch sử PriceAdjustmentHistory: txtStartTime hôm nay-31,
 *   txtEndTime hôm nay, trống bỏ lọc (clearable). Trước đây 2020-2030.
 * - bao-cao DrugDeliveryStatistics: startTime hôm nay 00:00, endTime
 *   hôm nay+1 giờ, ô txtSRM Họ tên/Số thẻ/Số hóa đơn gửi keyWork.
 *   Trước đây 2020-2030 + ô tìm gửi keyword bị API bỏ qua.
 * - thuoc-qua-han ExpiredDrugsView: select sel_gqrq gửi gpyf
 *   0/7/1/2/3/4/6. Trước đây listParams gpyf=0 cố định. Panel cảnh báo
 *   trang chủ giữ gpyf=0.
 * Ngày không clearable ở panel API DateTime không nullable (xóa trắng
 * giữ mặc định như mua-thuoc dot-1622); endTime BETWEEN gửi cuối ngày.
 * Không đụng token #106, Shell, HO71.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1641 PDS residual filter gốc thay listParams hardcode', () => {
  it('don-hang startTime -1 tháng/endTime hôm nay endOfDay, ffzt Tất cả -1 numeric', () => {
    const page = readApp('src/app/don-hang/page.tsx');
    expect(page).not.toContain("listParams: { ffzt: -1");
    // dot-1757: trừ 1 tháng kẹp cuối tháng như AddMonths(-1) gốc.
    expect(page).toContain('const startTime = formatLocalDate(addMonthsClamped(now, -1));');
    expect(page).toContain(
      "{ name: 'startTime', label: 'Từ ngày', type: 'date', defaultValue: startTime }",
    );
    expect(page).toContain(
      "{ name: 'endTime', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endTime }",
    );
    expect(page).toContain(
      "{ name: 'ffzt', label: 'Trạng thái phát thuốc', numeric: true, defaultValue: '-1', options: [",
    );
    expect(page).toContain("{ value: '-1', label: 'Tất cả' }, { value: '0', label: 'Chưa phát' },");
  });

  it('duyet-mua-thuoc kssj đầu tháng/jssj hôm nay, không endOfDay, bỏ listParams', () => {
    const page = readApp('src/app/duyet-mua-thuoc/page.tsx');
    expect(page).not.toContain("listParams: { kssj: '2020-01-01'");
    // dot-2154: needle cập nhật theo dot-2044 — đầu tháng theo lịch
    // bệnh viện ICT (hospitalMonthStart), không getter local server
    // UTC (sáng 01 ICT lùi 1 tháng); hành vi kssj giữ nguyên.
    expect(page).toContain('const kssj = hospitalMonthStart(now);');
    expect(page).not.toContain('new Date(now.getFullYear(), now.getMonth(), 1)');
    expect(page).toContain(
      "{ name: 'kssj', label: 'Thời gian đơn hàng từ', type: 'date', defaultValue: kssj }",
    );
    expect(page).toContain("{ name: 'jssj', label: 'Đến', type: 'date', defaultValue: jssj }");
    expect(page).not.toContain("name: 'jssj', label: 'Đến', type: 'date', endOfDay: true");
  });

  it('duyet-gia lịch sử startTime -31/endTime hôm nay clearable', () => {
    const page = readApp('src/app/duyet-gia/page.tsx');
    expect(page).not.toContain("listParams: { startTime: '2020-01-01'");
    // dot-2154: needle cập nhật theo dot-2044 — hôm nay-31 theo lịch
    // bệnh viện ICT (hospitalDateOffset), không getter local server
    // UTC (00:00–06:59 ICT lùi 1 ngày); hành vi -31 giữ nguyên.
    expect(page).toContain('const historyStart = hospitalDateOffset(now, -31);');
    expect(page).not.toContain('now.getDate() - 31');
    expect(page).toContain(
      "{ name: 'startTime', label: 'Từ ngày', type: 'date', defaultValue: historyStart, clearable: true }",
    );
    expect(page).toContain(
      "{ name: 'endTime', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: historyEnd, clearable: true }",
    );
  });

  it('bao-cao phát thuốc ngày hôm nay + searchParam keyWork', () => {
    const page = readApp('src/app/bao-cao/page.tsx');
    expect(page).not.toContain("listParams: { startTime: '2020-01-01'");
    expect(page).toContain(
      "{ name: 'startTime', label: 'Ngày bắt đầu', type: 'date', defaultValue: today }",
    );
    expect(page).toContain(
      "{ name: 'endTime', label: 'Ngày kết thúc', type: 'date', endOfDay: true, defaultValue: today }",
    );
    expect(page).toContain(
      "searchPlaceholder: 'Họ tên/Số thẻ/Số hóa đơn', searchParam: 'keyWork'",
    );
  });

  it('thuoc-qua-han gpyf select gốc, trang chủ giữ gpyf=0 cố định', () => {
    const page = readApp('src/app/thuoc-qua-han/page.tsx');
    expect(page).not.toContain('listParams: { gpyf: 0 }');
    expect(page).toContain(
      "{ name: 'gpyf', label: 'Hạn dùng', numeric: true, defaultValue: '0', options: [",
    );
    for (const opt of [
      "{ value: '0', label: 'Đã hết hạn' }, { value: '7', label: 'Hết hạn hôm nay' },",
      "{ value: '1', label: 'Hết hạn trong 1 tháng' }, { value: '2', label: 'Hết hạn trong 2 tháng' },",
      "{ value: '3', label: 'Hết hạn trong 3 tháng' }, { value: '4', label: 'Hết hạn sau 3 tháng' },",
      "{ value: '6', label: 'Hết hạn sau 6 tháng' },",
    ]) expect(page).toContain(opt);
    expect(readApp('src/app/page.tsx')).toContain('listParams: { gpyf: 0 }');
  });

  it('bằng chứng gốc + backend/SQL', () => {
    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(apply).toContain('DateTime.Now.AddMonths(-1)');
    expect(apply).toContain('DateTime.Now.AddHours(1)');
    expect(apply).toContain('EnumSLDDeliveryStatus.None.ToDescSelectList()');
    expect(apply).toContain('var ffzt = $("#ffzt").val() === "" ? -1 : $("#ffzt").val();');
    expect(
      readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/BillManage/ApplyDmnService.cs'),
    ).toContain('AND sld.CreateTime BETWEEN @startTime AND @endTime');

    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/PurchaseApproval.cshtml',
    );
    expect(approval).toContain('value="@DateTime.Now.ToString("yyyy-MM-01")"');
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PurchaseRepo.cs',
      ),
    ).toContain("BETWEEN @kssj  AND  @jssj+' 23:59:59'");

    const history = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentHistory.cshtml',
    );
    expect(history).toContain('DateTime.Now.AddDays(-31)');
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStorageDmnService.cs',
      ),
    ).toContain('" and yptj.zxsj<@endTime"');

    const delivery = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/ReportManage/Views/Outpatient/DrugDeliveryStatistics.cshtml',
    );
    expect(delivery).toContain('placeholder="Họ tên/Số thẻ/Số hóa đơn"');
    expect(delivery).toContain('DateTime.Now.AddHours(1)');
    expect(
      readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/ReportManageController.cs'),
    ).toContain('public string keyWork { get; set; }');
    expect(
      readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/TSQL/TSqlOutpatient.cs'),
    ).toContain("cf.CardNo LIKE '%'+@srm+'%'");

    const expired = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    expect(expired).toContain('<option value="7">Hết hạn hôm nay</option>');
    expect(expired).toContain('var gpyf = $("#sel_gqrq").val();');
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
      ),
    ).toContain('switch (gpyf)');
  });
});
