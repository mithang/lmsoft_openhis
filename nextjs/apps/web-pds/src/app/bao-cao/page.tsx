import { Shell } from '@/components/Shell';
import { ParityPanel } from '@/components/ParityPanel';
import { StockActionPanel } from '@/components/StockActionPanel';
import { formatLocalDate } from '@/lib/local-date';
import { requireOperator } from '@/lib/require-operator';
import { YFBM_OPTIONS } from '@/lib/yfbm-options';

export const dynamic = 'force-dynamic';

/** /bao-cao — dot-151 parity lõi kho PDS (bọc controller gốc, dữ liệu thật).
 * dot-1603: panel SelectStockTotal bỏ filter yfbmCode chết (API không
 * truyền req.yfbmCode, service lấy Constants.CurrentYfbm của phiên —
 * cùng lớp kiem-ke dot-1588) và cột dw trống (SQL không select dw)
 * thay gg/deptName có thật trong SQL/VO. dot-1641: panel phát thuốc
 * gốc DrugDeliveryStatistics (startTime = hôm nay 00:00, endTime =
 * hôm nay+1 giờ, ô txtSRM "Họ tên/Số thẻ/Số hóa đơn") trước đây bị
 * hardcode listParams 2020-2030 và ô tìm gửi keyword bị API bỏ qua
 * (param gốc keyWork, SQL LIKE xm/CardNo/Fph) — nay filter date mặc
 * định hôm nay (endTime cuối ngày, SQL CreateTime BETWEEN; không
 * clearable vì API DateTime không nullable) + searchParam keyWork. */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1641: gốc DrugDeliveryStatistics startTime = hôm nay 00:00,
  // endTime = DateTime.Now.AddHours(1) (lịch local).
  const today = formatLocalDate(new Date());
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo dược</h1>
      <p className="mt-1 text-sm text-slate-600">Báo cáo dữ liệu thật từ dữ liệu gốc + PSI gốc. Các mẫu in của Web gốc chưa tích hợp — ghi rõ, không bịa số liệu.</p>

      <ParityPanel config={{ 
        listEndpoint: '/api/ReportManage/GetDrugDeliveryList',
        columns: [
          { key: 'xm', header: 'Bệnh nhân' }, { key: 'cfh', header: 'Số đơn thuốc' },
          { key: 'ypmc', header: 'Tên thuốc' }, { key: 'sl', header: 'Số lượng phát', align: 'right' },
          { key: 'fyrq', header: 'Ngày phát' },
        ],
        rowKey: 'cfh', filters: [
          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },
          { name: 'startTime', label: 'Ngày bắt đầu', type: 'date', defaultValue: today },
          { name: 'endTime', label: 'Ngày kết thúc', type: 'date', endOfDay: true, defaultValue: today },
        ], searchPlaceholder: 'Họ tên/Số thẻ/Số hóa đơn', searchParam: 'keyWork', emptyTitle: 'Chưa có số liệu phát thuốc trong kỳ',
        note: 'Thống kê phát thuốc ngoại trú.',
      }} />
      <ParityPanel config={{ 
        listEndpoint: '/api/PharmacyDrugStorage/SelectStockTotal', paged: true,
        listParams: { sidx: 'ypCode', sord: 'asc' },
        columns: [
          { key: 'ypCode', header: 'Mã thuốc' }, { key: 'ypmc', header: 'Tên thuốc' },
          { key: 'gg', header: 'Quy cách' }, { key: 'deptName', header: 'Kho / bộ phận' },
          { key: 'Kcslstr', header: 'Tồn kho', align: 'right' },
        ],
        rowKey: 'ypCode', searchPlaceholder: 'Mã/tên thuốc', searchParam: 'inputCode', emptyTitle: 'Chưa có tồn kho',
        note: 'Tổng tồn tại kho hiện tại của phiên đăng nhập (gốc StockQuery lấy kho hiện tại phía máy chủ, không chọn kho ở panel này).',
      }} />
      <StockActionPanel config={{ title: 'Danh sách đại loại thuốc', endpoint: '/api/ReportManage/GetDlList', fields: [],
        resultColumns: [
          { key: 'dlcode', header: 'Mã đại loại' }, { key: 'dlmc', header: 'Tên đại loại' },
        ],
        resultEmptyText: 'Chưa có đại loại thuốc.' }} />
      <StockActionPanel config={{ title: 'Phân loại thuốc', endpoint: '/api/ReportManage/GetMedicineClassification', fields: [],
        resultColumns: [
          { key: 'ypflCode', header: 'Mã phân loại' }, { key: 'ypflmc', header: 'Tên phân loại' },
          { key: 'py', header: 'Mã vần' }, { key: 'bz', header: 'Ghi chú' },
          { key: 'zt', header: 'Trạng thái', align: 'center', labels: { '1': 'Hiệu lực', '0': 'Không hiệu lực' } },
        ],
        resultEmptyText: 'Chưa có phân loại thuốc.' }} />
    </Shell>
  );
}
