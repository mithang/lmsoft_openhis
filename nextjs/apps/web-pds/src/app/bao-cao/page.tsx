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
 * clearable vì API DateTime không nullable) + searchParam keyWork.
 * dot-1800: panel phát thuốc trước chỉ 5 cột (xm/cfh/ypmc/sl/fyrq)
 * trong khi SQL drug_deliver_statistics + DrugDeliveryEntity trả
 * 14 field — thiếu tuổi/số thẻ/số hóa đơn/hãng thuốc/giá nhập/
 * tổng giá nhập/đơn giá lẻ/tổng lẻ/đơn vị bộ phận nên không đối
 * chiếu được tiền phát thuốc và tìm theo số thẻ/hóa đơn (SQL LIKE
 * xm/CardNo/Fph) ra dòng không thấy mã khớp. Nay đủ 14 cột đúng
 * thứ tự SQL, nhãn theo summary entity (xm 'Họ tên', sl 'Số lượng
 * kèm đơn vị' là chuỗi kèm đơn vị nên bỏ align right); gốc là
 * report iframe không formatter toFixed nên không gắn money2
 * (fix-forward verify-1787). Endpoint/keyWork/rowKey giữ nguyên. dot-1869: zt panel phân loại thuốc header 'Hiệu lực' + bỏ align 'center' (mặc định left) đúng colModel SysMedicineClassification/Index label "Hiệu lực" align "left" (trước 'Trạng thái'/center); labels Hiệu lực/Không hiệu lực giữ nguyên. dot-1955: py panel phân loại header 'Mã đầu chữ' đúng colModel SysMedicineClassification/Index:51 (trước 'Mã vần' dịch cũ, lệch mọi trang py khác); placeholder bao-cao giữ nguyên chờ parent. */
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
          { key: 'xm', header: 'Họ tên' }, { key: 'nl', header: 'Tuổi', align: 'right' },
          { key: 'CardNo', header: 'Số thẻ' }, { key: 'cfh', header: 'Số đơn thuốc' },
          { key: 'fph', header: 'Số hóa đơn' }, { key: 'fyrq', header: 'Ngày phát thuốc' },
          { key: 'ypmc', header: 'Tên thuốc' }, { key: 'ycmc', header: 'Tên hãng thuốc' },
          { key: 'sl', header: 'Số lượng kèm đơn vị' },
          { key: 'jj', header: 'Đơn giá nhập', align: 'right' },
          { key: 'jjze', header: 'Tổng giá nhập', align: 'right' },
          { key: 'lsj', header: 'Đơn giá bán lẻ', align: 'right' },
          { key: 'lsze', header: 'Tổng giá bán lẻ', align: 'right' },
          { key: 'bmdw', header: 'Đơn vị bộ phận' },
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
          { key: 'py', header: 'Mã đầu chữ' }, { key: 'bz', header: 'Ghi chú' },
          { key: 'zt', header: 'Hiệu lực', labels: { '1': 'Hiệu lực', '0': 'Không hiệu lực' } },
        ],
        resultEmptyText: 'Chưa có phân loại thuốc.' }} />
    </Shell>
  );
}
