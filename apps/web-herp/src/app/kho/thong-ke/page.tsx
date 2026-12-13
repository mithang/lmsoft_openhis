import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kho/thong-ke — Thống kê nhập–xuất–tồn.
 * Gốc .NET: xem ROUTE-INVENTORY.md.
 */
export default async function ThongKePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thống kê nhập–xuất–tồn</h1>
      <p className="mt-1 text-sm text-slate-600">
        Thống kê nhập–xuất–tồn (PSI) theo kho và thời gian: tổng nhập, tổng xuất, tồn đầu/cuối kỳ — bảng tổng hợp chuẩn SCM.
      </p>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="PSIStatisticsController.PSIStatisticsInfoList (HerpDb kf_kcxx/kf_crkmx)"
        unlock="Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336."
      />
      <BlockedActionForm
        hint='Form dưới đây thể hiện đúng các trường lọc gốc. Bấm “Thống kê” khi chưa mở khóa sẽ chỉ hiện trạng thái chặn — không trả danh sách giả.'
        fields={[
          { name: 'kf', label: 'Kho (kf)', placeholder: 'Mã kho' },
          { name: 'ksrq', label: 'Từ ngày (ksrq)', placeholder: '' },
          { name: 'jsrq', label: 'Đến ngày (jsrq)', placeholder: '' }
        ]}
        submitLabel='Thống kê'
        kind='BLOCKED-NO-API'
        endpoint='PSIStatisticsController.PSIStatisticsInfoList (HerpDb kf_kcxx/kf_crkmx)'
        unlock='Chạy lại Herp Web 5236 (quyết RAM/shed) hoặc thêm endpoint tương ứng vào Herp.API 5336.'
      />
    </Shell>
  );
}
