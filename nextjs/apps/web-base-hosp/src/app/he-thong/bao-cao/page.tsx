import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý báo cáo (ReportManagement) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 * dot-1494: audit dot-1449 vs gốc Index.cshtml — ReportId=ismx đúng;
 * prompt ReportStatus sai gốc (gốc 2 link Bật/Vô hiệu cố định "1"/"0"
 * theo isty, chỉ dòng chi tiết) nên bỏ prompt, payload nguyên
 * {ReportId: ismx, ReportStatus: '1'|'0'}. Chạy báo cáo gốc = iframe
 * ReportUrl nhận dữ liệu GetReportMXData — thiếu ReportUrl/Report
 * Server ở cổng mới nên BLOCKED explicit qua note, không nút giả;
 * mã nội bộ ismx/isty/parentId ẩn khỏi lưới như gốc hidden:true.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý báo cáo</h1>
      <BaseCrudClient config={{ title: "Quản lý báo cáo", description: "Quản lý báo cáo: danh mục báo cáo + cây chi tiết báo cáo. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'ReportManagement_GetReportTree', idField: 'Id', fields: [{ name: 'ReportName', label: 'Tên báo cáo', required: true }, { name: 'ReportCode', label: 'Mã báo cáo' }, { name: 'ismx', label: 'Mã chi tiết (ismx)', hideInForm: true, hideInTable: true }, { name: 'isty', label: 'Trạng thái (isty)', hideInForm: true, hideInTable: true }, { name: 'parentId', label: 'Mã cấp trên', hideInForm: true, hideInTable: true }, { name: 'HospitalCode', label: 'Mã bệnh viện', required: true, hideInTable: true }, { name: 'SystemCode', label: 'Mã hệ thống', hideInTable: true }, { name: 'ReportType', label: 'Loại báo cáo', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Báo cáo chương trình' }, { value: '2', label: 'Báo cáo truy vấn' }] }, { name: 'SystemName', label: 'Tên hệ thống', required: true, hideInTable: true }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1', required: true, hideInTable: true } ], formAction: 'ReportManagement_GetReportMXData', submitAction: 'ReportManagement_SubmitFormMain', deleteAction: 'ReportManagement_ReportDelMain', note: 'Chạy/thiết kế báo cáo chưa mở ở cổng mới: gốc nhúng máy chủ báo cáo ngoài (cấu hình ReportUrl) và gửi dữ liệu báo cáo sang đó, cổng mới chưa có cấu hình này — không nút giả.', rowActions: [{ label: 'Bật báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=1' }, showWhen: [{ field: 'ismx', notEquals: '0' }, { field: 'ismx', notEquals: '' }, { field: 'parentId', notEquals: '' }, { field: 'isty', equals: '0' }] }, { label: 'Vô hiệu báo cáo', action: 'ReportManagement_ReportStopOrON', params: { ReportId: 'ismx', ReportStatus: '=0' }, showWhen: [{ field: 'ismx', notEquals: '0' }, { field: 'ismx', notEquals: '' }, { field: 'parentId', notEquals: '' }, { field: 'isty', notEquals: '0' }] }] }} />
    </Shell>
  );
}
