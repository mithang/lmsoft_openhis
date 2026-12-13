import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chung-tu/tam-luu — Chứng từ tạm lưu.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function TamLuuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chứng từ tạm lưu</h1>
      <p className="mt-1 text-sm text-slate-600">
        Chứng từ nhập/xuất đang lưu tạm (chưa duyệt): xem, tiếp tục xử lý hoặc xóa chứng từ tạm (DeleteTemporaryCrkdj).
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="OutOrInStorageBillController.MyTemporaryCrkdj / DeleteTemporaryCrkdj / QueryTemporaryCrkmx (HerpDb kf_crkdj)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Tìm chứng từ tạm lưu” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'crkdh', label: 'Số chứng từ (crkdh)', placeholder: 'Số chứng từ tạm lưu' },
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' }
        ]}
        submitLabel='Tìm chứng từ tạm lưu'
        kind='BLOCKED-NO-API'
        endpoint='OutOrInStorageBillController.MyTemporaryCrkdj / DeleteTemporaryCrkdj / QueryTemporaryCrkmx (HerpDb kf_crkdj)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
