import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ca-mo — Quản lý ca mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function OperationListPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Quản lý ca mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục phẫu thuật dùng cho đơn xin mổ và sắp xếp (OpOperation): tên và mã phẫu thuật, phân loại. Danh mục này là dữ liệu nền — sửa danh mục ảnh hưởng đơn mổ mới lập sau đó.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — OROperationRepo / CommonDmnService.GetOperations (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint ca mổ vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm ca mổ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'ssmc', label: 'Tên phẫu thuật (ssmc)', placeholder: 'Tên phẫu thuật' },
          { name: 'ssdm', label: 'Mã phẫu thuật (ssdm)', placeholder: 'Mã phẫu thuật' },
        ]}
        submitLabel='Tìm ca mổ'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — OROperationRepo / CommonDmnService.GetOperations (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint ca mổ vào OR.API 5331.'
      />

    </Shell>
  );
}
