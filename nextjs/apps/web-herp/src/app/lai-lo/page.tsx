import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { LOSS_PROFIT_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/**
 * lai-lo — Lãi / lỗ kho (dot-146: dữ liệu thật qua Herp.API bọc logic gốc).
 * dot-1540: đúng gốc QueryProfitAndLoss — getSearchPostData
 * {startTime: đầu tháng, endTime: hôm nay, syyy: ddlSYYY (Id nguyên
 * nhân, LossReasonList Id/syyy như GetLossProfitReasonListByType),
 * inputCode, sybz: -1 Tất cả/0 Báo hỏng/1 Báo thừa} lồng param
 * LossAndProditSearchDTO qua BFF (trang cũ kssj/jssj phẳng bị backend
 * bỏ, param null -> lưới luôn rỗng); cột tường minh LOSS_PROFIT_COLUMNS
 * (sybz formatter Báo thừa/Báo hỏng, productId hidden gốc không hiện);
 * warehouseId chọn từ CurrentUserKfList (kfId/kfName, tự chọn kho đầu
 * = kho hiện tại gốc) thay nhập GUID tay. Lưới tự tải khi mở như
 * GridSyxxmx() gốc (chờ nạp kfList rồi tải 1 lần với kho đã chọn).
 */
export default async function Page() {
  const operator = await requireOperator();
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const firstOfMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Lãi / lỗ kho', description: 'Nguyên nhân lãi/lỗ, truy vấn và nộp lãi/lỗ — đúng bản gốc.',
        action: 'LossProfitList', columns: LOSS_PROFIT_COLUMNS,
        searchFields: [
          { name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true },
          { name: 'sybz', label: 'Tình hình lãi lỗ', type: 'select', defaultValue: '-1', optionsNoEmpty: true, options: [{ value: '-1', label: 'Tất cả' }, { value: '0', label: 'Báo hỏng' }, { value: '1', label: 'Báo thừa' }] },
          { name: 'inputCode', label: 'Từ khóa', placeholder: 'Phiên âm/Tên' },
          { name: 'startTime', label: 'Bắt đầu ngày', type: 'date', defaultValue: firstOfMonth },
          { name: 'endTime', label: 'Kết thúc ngày', type: 'date', defaultValue: today },
          { name: 'syyy', label: 'Nguyên nhân lãi lỗ', type: 'select', optionsAction: 'LossReasonList', optionsValueKey: 'Id', optionsTextKey: 'syyy' },
        ],
        toolbarActions: [{ label: 'Sinh số phiếu lãi/lỗ', action: 'GenerateLossDjh' }],
      }} />
    </Shell>
  );
}
