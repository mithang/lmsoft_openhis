import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gay-me — Gây mê.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function AnesthesiaPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Gây mê</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục gây mê (OPAnesthesia): phương pháp gây mê và bác sĩ gây mê phục vụ ca mổ. Phương pháp gây mê gắn với từng ca mổ ở bước sắp xếp — đổi phương pháp sau khi xếp phải được ghi nhận lại.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — CommonDmnService.GetAneslist (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint gây mê vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường danh mục gốc. Bấm “Lưu gây mê” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'mzys', label: 'Bác sĩ gây mê (mzys)', placeholder: 'Bác sĩ gây mê' },
          { name: 'AnesCode', label: 'Mã gây mê (AnesCode)', placeholder: 'Mã phương pháp gây mê' },
        ]}
        submitLabel='Lưu gây mê'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — CommonDmnService.GetAneslist (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint gây mê vào OR.API 5331.'
      />

    </Shell>
  );
}
