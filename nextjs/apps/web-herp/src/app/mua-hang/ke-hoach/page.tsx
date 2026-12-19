import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { PLAN_COLUMNS, PLAN_DETAIL_COLUMNS } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/ke-hoach — Kế hoạch mua hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kế hoạch mua hàng', description: 'Lập/duyệt/hủy kế hoạch mua — đúng bản gốc.',
        action: 'PlanInfo',
        searchFields: [{ name: 'cgdh', label: 'Số kế hoạch' }, { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' }, { name: 'auditState', label: 'Trạng thái duyệt', type: 'select', options: [{ value: '0', label: 'Chờ xử lý' }, { value: '1', label: 'Đã duyệt' }, { value: '2', label: 'Không duyệt' }, { value: '3', label: 'Đã hủy' }, { value: '4', label: 'Lưu tạm' }] }],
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
