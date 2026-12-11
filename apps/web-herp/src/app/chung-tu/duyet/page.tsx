import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chung-tu/duyet — Duyệt chứng từ.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function DuyetChungTuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Duyệt chứng từ</h1>
      <p className="mt-1 text-sm text-slate-600">
        Duyệt chứng từ nhập/xuất kho: xem chứng từ chờ duyệt, duyệt hoặc trả về tạm lưu, cập nhật số hóa đơn (UpdateFph).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="OutOrInStorageBillController.Approval / SubmitReceiptApproval / UpdateFph (HerpDb kf_crkdj)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm chứng từ chờ duyệt” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'crkdh', label: 'Số chứng từ (crkdh)', placeholder: 'Số chứng từ chờ duyệt' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' }
        ]}
        submitLabel='Tìm chứng từ chờ duyệt'
        kind='BLOCKED-NO-API'
        endpoint='OutOrInStorageBillController.Approval / SubmitReceiptApproval / UpdateFph (HerpDb kf_crkdj)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
