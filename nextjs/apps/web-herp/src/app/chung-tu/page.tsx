import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chung-tu — Chứng từ kho.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ChungTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng từ kho</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chứng từ nhập/xuất kho (crkdj/crkmx): tra cứu chứng từ, xem chi tiết chứng từ theo số phiếu, tra cứu đơn xin lĩnh của khoa.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="OutOrInStorageBillController.Query / ApplyBillController.Query (HerpDb kf_crkdj)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm chứng từ” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'crkdh', label: 'Số chứng từ (crkdh)', placeholder: 'Số chứng từ nhập/xuất' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' },
          { name: 'sldh', label: 'Số đơn xin lĩnh (sldh)', placeholder: 'Số đơn xin lĩnh' }
        ]}
        submitLabel='Tìm chứng từ'
        kind='BLOCKED-NO-API'
        endpoint='OutOrInStorageBillController.Query / ApplyBillController.Query (HerpDb kf_crkdj)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
