import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /sap-xep — Sắp xếp ca mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ArrangeListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Sắp xếp ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Sắp xếp ca mổ đã duyệt: xếp phòng mổ, ekip mổ, bác sĩ gây mê và giờ mổ (pattern SurgiNet: bảng xếp ca theo phòng và khung giờ). Ca chưa xếp xong không hiển thị giờ mổ giả.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OpArrangementDmnService.GetGridList (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint sắp xếp vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc (nhân viên, trạng thái mổ, phòng). Bấm “Tìm ca mổ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'staffname', label: 'Tên nhân viên (staffname)', placeholder: 'Tên phẫu thuật viên / nhân viên' },
          { name: 'sszt', label: 'Trạng thái mổ (sszt)', placeholder: 'Trạng thái ca mổ' },
          { name: 'roomlist', label: 'Phòng mổ (roomlist)', placeholder: 'Phòng mổ đã xếp' },
        ]}
        submitLabel='Tìm ca mổ'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OpArrangementDmnService.GetGridList (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint sắp xếp vào OR.API 5331.'
      />

    </Shell>
  );
}
