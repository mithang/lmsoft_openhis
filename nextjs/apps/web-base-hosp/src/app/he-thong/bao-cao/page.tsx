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
      <BaseCrudClient config={{ title: "Quản lý báo cáo", description: "Quản lý báo cáo (SysReportManagement): danh mục báo cáo + cây chi tiết báo cáo (MianForm). Dữ liệu thật qua BaseController (ReportManagement) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'ReportManagement_GetReportTree', idField: 'Id', fields: [{ name: 'HospitalCode', label: 'Mã bệnh viện' , required: true}, { name: 'ReportName', label: 'Tên báo cáo' , required: true}, { name: 'Name', label: 'Tên' , required: true}, { name: 'ReportCode', label: 'Mã báo cáo' }, { name: 'SystemCode', label: 'Mã hệ thống' }, { name: 'ReportType', label: 'Loại báo cáo', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Báo cáo chương trình' }, { value: '2', label: 'Báo cáo truy vấn' }] }, { name: 'SystemName', label: 'Tên hệ thống', required: true }, { name: 'px', label: 'Thứ tự', type: 'number', required: true } ], formAction: 'ReportManagement_GetReportMXData', submitAction: 'ReportManagement_SubmitFormMain', deleteAction: 'ReportManagement_ReportDelMain', rowActions: [{ label: 'Bật/tắt báo cáo', action: 'ReportManagement_ReportStopOrON', params: { keyValue: 'Id' } }] }} />
    </Shell>
  );
}
