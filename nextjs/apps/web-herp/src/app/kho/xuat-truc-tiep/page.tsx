import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/xuat-truc-tiep — Xuất trực tiếp.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function XuatTrucTiepPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Xuất trực tiếp</h1>
      <p className="mt-1 text-sm text-slate-600">
        Xuất trực tiếp vật tư cho khoa (zjck): không qua kho trung gian, tạo phiếu xuất trực tiếp và lưu ngay.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="StorageController.DirectDelivery / GetNewZjckdh / SaveDirectDelivery (HerpDb kf_crkmx, zjck)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm phiếu xuất trực tiếp” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'zjckdh', label: 'Số phiếu xuất TT (zjckdh)', placeholder: 'Số phiếu xuất trực tiếp' },
          { name: 'ks', label: 'Khoa nhận (ks)', placeholder: 'Mã khoa nhận' }
        ]}
        submitLabel='Tìm phiếu xuất trực tiếp'
        kind='BLOCKED-NO-API'
        endpoint='StorageController.DirectDelivery / GetNewZjckdh / SaveDirectDelivery (HerpDb kf_crkmx, zjck)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
