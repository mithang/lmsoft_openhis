import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý báo cáo (ReportManagement) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý báo cáo</h1>
      <BaseCrudClient config={{ title: "Quản lý báo cáo", description: "Quản lý báo cáo: danh mục báo cáo + cây chi tiết báo cáo. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ReportManagement_GetReportTree', idField: 'Id', fields: [{ name: 'ReportName', label: 'Tên báo cáo', required: true }, { name: 'ReportCode', label: 'Mã báo cáo' }, { name: 'ismx', label: 'Mã chi tiết (ismx)', hideInForm: true }, { name: 'isty', label: 'Trạng thái (isty)', hideInForm: true }, { name: 'parentId', label: 'Mã cấp trên', hideInForm: true }, { name: 'HospitalCode', label: 'Mã bệnh viện', required: true, hideInTable: true }, { name: 'SystemCode', label: 'Mã hệ thống', hideInTable: true }, { name: 'ReportType', label: 'Loại báo cáo', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Báo cáo chương trình' }, { value: '2', label: 'Báo cáo truy vấn' }] }, { name: 'SystemName', label: 'Tên hệ thống', required: true, hideInTable: true }, { name: 'px', label: 'Thứ tự', type: 'number', required: true, hideInTable: true } ], formAction: 'ReportManagement_GetReportMXData', submitAction: 'ReportManagement_SubmitFormMain', deleteAction: 'ReportManagement_ReportDelMain', rowActions: [{ label: 'Bật/tắt báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx' }, promptField: { name: 'ReportStatus', label: 'Trạng thái báo cáo mới (1 = bật, 0 = vô hiệu; chỉ dòng chi tiết ismx khác 0)', allowedValues: ['0', '1'] } }] }} />
    </Shell>
  );
}
