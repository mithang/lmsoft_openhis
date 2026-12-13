import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /nhan-vien — Nhân viên phòng mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function StaffPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhân viên phòng mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Nhân viên phòng mổ (OPStaff): phẫu thuật viên, bác sĩ gây mê, điều dưỡng và nhân viên lưu động (GetFloatStaffList — nhân viên có thể điều sang phòng khác). Phân công ekip xem ở trang Sắp xếp ca mổ.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — ORStaffRepo / CommonDmnService.GetStafflist (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint nhân viên vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường danh mục gốc. Bấm “Lưu nhân viên” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'staffname', label: 'Tên nhân viên (staffname)', placeholder: 'Tên nhân viên phòng mổ' },
          { name: 'staffcode', label: 'Mã nhân viên', placeholder: 'Mã nhân viên' },
        ]}
        submitLabel='Lưu nhân viên'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — ORStaffRepo / CommonDmnService.GetStafflist (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint nhân viên vào OR.API 5331.'
      />

    </Shell>
  );
}
