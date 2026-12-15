import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-155 Sett phần 2 — dữ liệu/ghi thật qua Sett.API /api/Parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Báo cáo viện phí</h1>
      <p className="mt-1 text-sm text-slate-600">Thống kê doanh thu thật từ mz_js (quyết toán hiệu lực). Mẫu in Report Server gốc chưa có — số liệu gốc, không phải mẫu in.</p>
      <SettParityPanel sections={[
        { title: 'Doanh thu theo ngày', action: 'Report_GetRevenueByDay', autoLoad: true,
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ngay', label: 'Ngày' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
        { title: 'Doanh thu theo khoa', action: 'Report_GetRevenueByDept',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'ks', label: 'Khoa' }, { key: 'jsCount', label: 'Số quyết toán' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'xjzf', label: 'Tiền mặt' }] },
              // dot-158 phần 5
        { title: 'Tổng hợp phân tích (DataAnalysis)', action: 'DataAnalysis_GetSummary', autoLoad: true, fields: [],
          columns: [{ key: 'doanhThuNgoaiTru', label: 'DT ngoại trú' }, { key: 'quyetToanNgoaiTru', label: 'QT ngoại trú' }, { key: 'doanhThuNoiTru', label: 'DT nội trú' }, { key: 'quyetToanNoiTru', label: 'QT nội trú' }, { key: 'dangKyKham', label: 'Đăng ký khám' }] },
        { title: 'Chi phí theo đại loại (ExpenseManage)', action: 'ExpenseManage_GetSummary',
          fields: [{ name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }],
          columns: [{ key: 'dl', label: 'Đại loại' }, { key: 'dongPhi', label: 'Dòng phí' }, { key: 'zje', label: 'Thành tiền' }] },
        { title: 'So sánh doanh thu tháng (Highcharts Common)', action: 'HighchartsCommon_GetSalaryNumCompared',
          fields: [], columns: [{ key: 'thang', label: 'Tháng' }, { key: 'zje', label: 'Doanh thu' }, { key: 'thangTruoc', label: 'Tháng trước' }] },
        { title: 'Danh mục mẫu báo cáo (Print/Sys_Report)', action: 'Print_GetReportList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa báo cáo' }],
          columns: [{ key: 'ReportCode', label: 'Mã' }, { key: 'ReportName', label: 'Tên báo cáo' }, { key: 'SystemName', label: 'Hệ thống' }, { key: 'ReportType', label: 'Loại' }] },
        { title: 'Nhật ký in hóa đơn (mz_fpdy)', action: 'Print_GetPrintData',
          fields: [{ name: 'fph', label: 'Số hóa đơn (fph)' }],
          columns: [{ key: 'dybh', label: 'Mã in' }, { key: 'jsnm', label: 'QT' }, { key: 'fph', label: 'Hóa đơn' }, { key: 'zje', label: 'Tổng tiền' }, { key: 'CreateTime', label: 'Thời gian' }] },
        { title: 'Mã vạch bệnh nhân (BarCode CODE128)', action: 'BarCode_GetBarCode',
          fields: [{ name: 'mzh', label: 'Số khám (mzh) / zyh / blh' }],
          columns: [{ key: 'code', label: 'Mã' }, { key: 'format', label: 'Chuẩn' }, { key: 'mzCount', label: 'Hồ sơ NT' }, { key: 'zyCount', label: 'Hồ sơ nội trú' }] },
      ]} />
    </Shell>
  );
}
