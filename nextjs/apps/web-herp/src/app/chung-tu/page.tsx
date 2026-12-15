import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/** chung-tu — Chứng từ kho (dot-146 dữ liệu thật; dot-160 form tạo nhiều dòng). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ kho', description: 'Truy vấn chứng từ nhập/xuất, chi tiết, cập nhật số hóa đơn — đúng OutOrInStorageBillController gốc. Tạo chứng từ nhiều dòng ở form dưới lưới.',
        action: 'ReceiptMain', fixedParams: { from: 'query' }, idField: 'crkId',
        searchFields: [
          { name: 'kssj', label: 'Từ ngày', type: 'date' }, { name: 'jssj', label: 'Đến ngày', type: 'date' },
          { name: 'pdh', label: 'Số phiếu' }, { name: 'fph', label: 'Số hóa đơn' },
          { name: 'djlx', label: 'Loại chứng từ', type: 'select', options: [
            { value: '1', label: 'Nhập kho ngoài' }, { value: '2', label: 'Xuất kho ngoài' },
            { value: '3', label: 'Xuất trực tiếp' }, { value: '4', label: 'Xuất theo phiếu lĩnh' },
            { value: '5', label: 'Trả lại nội bộ' },
          ] },
          { name: 'shzt', label: 'Trạng thái duyệt', type: 'select', options: [
            { value: '0', label: 'Chờ xử lý' }, { value: '1', label: 'Đã duyệt' },
            { value: '2', label: 'Không duyệt' }, { value: '3', label: 'Đã hủy' },
            { value: '4', label: 'Lưu tạm' },
          ] },
        ],
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        rowActions: [{ label: 'Cập nhật số hóa đơn', action: 'UpdateReceiptFph', params: { crkmxId: 'Id' }, promptField: { name: 'fph', label: 'Số hóa đơn' } }],
      }} />
      <ChungTuForm />
    </Shell>
  );
}
