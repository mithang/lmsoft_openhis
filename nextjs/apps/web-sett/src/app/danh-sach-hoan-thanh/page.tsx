import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-157: trang thật thay BlockedPanel, dữ liệu gốc qua Sett.API parity. */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh sách điều trị hoàn thành</h1>
      <p className="mt-1 text-sm text-slate-600">TherapeutistCompleteList gốc: việc điều trị đã hoàn thành + báo cáo giờ công kỹ thuật viên thật (TB_Sync_TreatmentServiceRecord).</p>
      <SettParityPanel sections={[
        { title: 'Điều trị hoàn thành', action: 'TherapeutistCompleteList_GetGridJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã BN)' }],
          columns: [{ key: 'patientName', label: 'Bệnh nhân' }, { key: 'serviceDescription', label: 'Dịch vụ' }, { key: 'serviceDate', label: 'Ngày' }, { key: 'therapistName', label: 'Kỹ thuật viên' }, { key: 'minutes', label: 'Phút' }, { key: 'units', label: 'Đơn vị' }] },
        { title: 'Báo cáo giờ công kỹ thuật viên', action: 'TherapeutistCompleteList_GetStaffReport', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Kỹ thuật viên' }],
          columns: [{ key: 'therapistName', label: 'Kỹ thuật viên' }, { key: 'soBanGhi', label: 'Số bản ghi' }, { key: 'tongPhut', label: 'Tổng phút' }, { key: 'tongDonVi', label: 'Tổng đơn vị' }] },
        { title: 'Kỹ thuật viên phục hồi', action: 'TherapeutistCompleteList_GetAllRehabDoctor', autoLoad: true,
          fields: [], columns: [{ key: 'therapistId', label: 'Mã' }, { key: 'therapistName', label: 'Tên' }] },
      ]} />
    </Shell>
  );
}
