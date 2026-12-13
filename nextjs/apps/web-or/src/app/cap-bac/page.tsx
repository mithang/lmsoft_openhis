import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /cap-bac — Cấp bậc vết mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function NotchGradePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Cấp bậc vết mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cấp bậc vết mổ (OpNotchGrade): phân loại cấp bậc vết mổ dùng khi ghi nhận sau mổ. Danh mục này là dữ liệu nền — sửa danh mục ảnh hưởng hồ sơ sau mổ mới lập sau đó.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — CommonDmnService.GetNotchGradelist (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint cấp bậc vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường danh mục gốc. Bấm “Lưu cấp bậc” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'gradename', label: 'Tên cấp bậc', placeholder: 'Tên cấp bậc vết mổ' },
          { name: 'gradecode', label: 'Mã cấp bậc', placeholder: 'Mã cấp bậc vết mổ' },
        ]}
        submitLabel='Lưu cấp bậc'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — CommonDmnService.GetNotchGradelist (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint cấp bậc vào OR.API 5331.'
      />

    </Shell>
  );
}
