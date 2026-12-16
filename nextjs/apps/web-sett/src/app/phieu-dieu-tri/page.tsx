import { Shell } from '@/components/Shell';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** dot-156 Sett phần 3 — dữ liệu/ghi thật qua Sett.API /api/Parity (allowlist 98). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phiếu điều trị — bản ghi phát hành</h1>
      <p className="mt-1 text-sm text-slate-600">IssueTreatRecord/TherapistAdvice gốc: bản ghi điều trị đồng bộ (TB_Sync_TreatmentServiceRecord) đọc/hủy thật; demo trống thì hiện trống thật.</p>
      <SettParityPanel sections={[
        { title: 'Bản ghi điều trị', action: 'IssueTreat_GetListJson', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa (tên/mã BN)'}],
          columns: [{ key: 'patientName', label: 'Bệnh nhân' }, { key: 'serviceCode', label: 'Dịch vụ' }, { key: 'serviceDescription', label: 'Mô tả' }, { key: 'serviceDate', label: 'Ngày' }, { key: 'therapistName', label: 'Kỹ thuật viên' }, { key: 'minutes', label: 'Phút' }, { key: 'units', label: 'Đơn vị' }], rowAction: { label: 'Hủy bản ghi', action: 'IssueTreat_Involid', paramKey: 'Id', rowKey: 'Id', confirm: 'Hủy bản ghi điều trị này?' } },
        { title: 'Gói điều trị (Treatment)', action: 'Treatment_Tjchaxun', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Từ khóa gói/mục điều trị'}],
          columns: [{ key: 'zhmc', label: 'Tên gói' }, { key: 'zhcode', label: 'Mã gói' }, { key: 'zlxmmc', label: 'Mục điều trị' }, { key: 'price', label: 'Giá' }, { key: 'sfdl', label: 'Đại loại' }], rowAction: { label: 'Xóa mục', action: 'Treatment_deleteid', paramKey: 'Id', rowKey: 'Id', confirm: 'Xóa mềm mục gói điều trị này?' } },
        { title: 'Thêm mục gói điều trị', action: 'Treatment_tianjia',
          fields: [{ name: 'zhcode', label: 'Mã gói (zhcode)' , required: true}, { name: 'zhmc', label: 'Tên gói' , required: true}, { name: 'zlxmmc', label: 'Mục điều trị' , required: true}, { name: 'price', label: 'Giá', type: 'number' , required: true}, { name: 'sfdl', label: 'Đại loại (sfdl)' , required: true}],
          columns: [{ key: 'zhcode', label: 'Mã gói' }], submitLabel: 'Thêm mục', confirm: 'Thêm mục gói điều trị?' },
      ]} />
    </Shell>
  );
}
