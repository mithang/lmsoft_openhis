import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { PRICE_ADJUSTMENT_COLUMNS } from '@/lib/dieu-chinh-gia';

export const dynamic = 'force-dynamic';

/** dieu-chinh-gia — Điều chỉnh giá (dot-146: dữ liệu thật qua Herp.API bọc logic gốc; dot-1381 cột tường minh + nhãn shzt EnumTjShzt; dot-1389 ids=wztjId — khóa thật SQL/VO, gốc ValidateData lấy wztjId, không có Id). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Điều chỉnh giá', description: 'Đề nghị/duyệt/thực thi điều chỉnh giá, lịch sử, lãi lỗ điều chỉnh — đúng bản gốc.',
        action: 'PriceApprovalList', idField: 'wztjId',
        searchFields: [{ name: 'inputCode', label: 'Mã tra nhanh' }, { name: 'shzt', label: 'Trạng thái duyệt', type: 'select', options: [{ value: '0', label: 'Chưa duyệt' }, { value: '1', label: 'Đã duyệt' }, { value: '2', label: 'Đã từ chối' }, { value: '3', label: 'Đã thu hồi' }] }],
        columns: PRICE_ADJUSTMENT_COLUMNS,
        rowActions: [
          { label: 'Duyệt', action: 'PriceApproval', params: { ids: 'wztjId', operationType: '=1' }, confirm: 'Duyệt điều chỉnh giá này?' },
          { label: 'Thực thi', action: 'PriceExecute', params: { ids: 'wztjId' }, confirm: 'Thực thi điều chỉnh giá? Giá vật tư sẽ thay đổi.' },
        ],
      }} />
    </Shell>
  );
}
