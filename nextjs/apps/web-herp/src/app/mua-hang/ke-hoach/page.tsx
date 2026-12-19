import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { PLAN_AUDIT_STATE_OPTIONS, PLAN_COLUMNS, PLAN_DETAIL_COLUMNS, herpPurchaseSearchDates } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/ke-hoach — Kế hoạch mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1663 đúng PurchasingPlanQuery gốc: kssj đầu tháng,
  // jssj hôm nay (BFF cuối ngày), auditState Tất cả=-1 tường
  // minh (assembleParam '' -> -1); trước ngày trống hiện mọi
  // thời gian (backend 1900..2999).
  const { firstOfMonth, today } = herpPurchaseSearchDates();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kế hoạch mua hàng', description: 'Lập/duyệt/hủy kế hoạch mua — đúng bản gốc.',
        action: 'PlanInfo',
        searchFields: [{ name: 'cgdh', label: 'Số kế hoạch', placeholder: 'Số phiếu kế hoạch' }, { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: firstOfMonth }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }, { name: 'auditState', label: 'Trạng thái duyệt', type: 'select', defaultValue: '-1', optionsNoEmpty: true, options: PLAN_AUDIT_STATE_OPTIONS }],
        columns: PLAN_COLUMNS, detailAction: 'PlanDetail', detailParam: 'cgdh', detailColumns: PLAN_DETAIL_COLUMNS, idField: 'cgdh',
        toolbarActions: [{ label: 'Sinh số kế hoạch', action: 'NewPlanBillNo' }],
        rowActions: [
          { label: 'Nộp duyệt', action: 'SubmitPlan', params: { cgdh: 'cgdh' }, confirm: 'Nộp kế hoạch này để duyệt?' },
          { label: 'Hủy kế hoạch', action: 'CancelPlan', params: { cgdh: 'cgdh' }, confirm: 'Hủy kế hoạch này?' },
        ],
      }} />
    </Shell>
  );
}
