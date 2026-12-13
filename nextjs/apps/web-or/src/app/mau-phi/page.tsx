import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /mau-phi — Mẫu phí mổ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ChargeTemplatePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Mẫu phí mổ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Mẫu phí mổ (SysChargeTemplate): mẫu khoản phí dùng khi tính phí ca mổ — khoản phí (GetDicChargeItems) gắn với từng ca. Mẫu phí sai làm sai tiền viện phí nên chỉ sửa khi có dữ liệu thật.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB OR nội bộ — SysChargeItemDmnService.ChargeTemplate_GetGridJson (chỉ OR Web 5231 đọc được)"
        unlock="Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mẫu phí vào OR.API 5331."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường mẫu phí gốc. Bấm “Lưu mẫu phí” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không lưu giả.'
        fields={[
          { name: 'chargename', label: 'Tên khoản phí', placeholder: 'Tên khoản phí trong mẫu' },
          { name: 'chargecode', label: 'Mã khoản phí', placeholder: 'Mã khoản phí' },
        ]}
        submitLabel='Lưu mẫu phí'
        kind='BLOCKED-NO-API'
        endpoint='DB OR nội bộ — SysChargeItemDmnService.ChargeTemplate_GetGridJson (chỉ OR Web 5231 đọc được)'
        unlock='Chạy lại OR Web 5231 (quyết RAM/shed) hoặc thêm endpoint mẫu phí vào OR.API 5331.'
      />

    </Shell>
  );
}
