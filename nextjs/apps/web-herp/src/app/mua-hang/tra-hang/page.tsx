import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { RETURNED_COLUMNS, RETURNED_DETAIL_COLUMNS, herpPurchaseSearchDates } from '@/lib/mua-hang';

export const dynamic = 'force-dynamic';

/** mua-hang/tra-hang — Trả hàng (dot-146: dữ liệu thật qua Herp.API bọc logic gốc). */
export default async function Page() {
  const operator = await requireOperator();
  // dot-1663 đúng Purchase/ReIndex gốc: kssj hôm nay-6 tháng,
  // jssj hôm nay (SQL tự +' 23:59:59'); trước ngày trống
  // hiện mọi thời gian (backend 1900..2999).
  const { sixMonthsAgo, today } = herpPurchaseSearchDates();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Trả hàng', description: 'Phiếu trả hàng nhà cung cấp — đúng bản gốc.',
        action: 'ReturnedGrid',
        searchFields: [{ name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: sixMonthsAgo }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today }],
        columns: RETURNED_COLUMNS, detailAction: 'ReturnedDetailById', detailParam: 'thId', detailColumns: RETURNED_DETAIL_COLUMNS, idField: 'thId',
        rowActions: [{ label: 'Xóa phiếu trả', action: 'ReturnedDelete', params: { thId: 'thId' }, confirm: 'Xóa phiếu trả này?' }],
      }} />
    </Shell>
  );
}
