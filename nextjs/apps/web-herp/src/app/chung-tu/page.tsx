import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { ChungTuForm } from '@/components/ChungTuForm';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_COLUMNS, CHUNG_TU_DETAIL_COLUMNS } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** chung-tu — Chứng từ kho (dot-146 dữ liệu thật; dot-160 form tạo nhiều dòng). */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ kho', description: 'Vấn chứng từ nhập/xuất, chi tiết — đúng bản gốc (truy vấn chỉ xem; bổ sung số hóa đơn ở Duyệt/Tạm lưu). Tạo chứng từ nhiều dòng ở biểu mẫu dưới lưới.',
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
        columns: CHUNG_TU_COLUMNS,
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: CHUNG_TU_DETAIL_COLUMNS,
      }} />
      <ChungTuForm />
    </Shell>
  );
}
