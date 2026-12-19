import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { PSI_STATISTICS_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/**
 * kho/thong-ke — Thống kê nhập–xuất–tồn (dot-146: dữ liệu thật qua Herp.API bọc logic gốc).
 * dot-1429: PsiStatistics chỉ nhận param PsiStatisticsDTO
 * (ksjzsj/jsjzsj/wzzt/srm/dl/rate/noPSI) — kssj/jssj/keyWord phẳng cũ
 * bị bỏ, lọc ngày/từ khóa không tác dụng. Gốc PSIStatistics/Index
 * getSearchPostData gửi ksjzsj/jsjzsj/srm; BFF bọc vào param,
 * warehouseId giữ phẳng ở request base (residual riêng).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thống kê nhập–xuất–tồn', description: 'Thống kê PSI theo kho/kỳ — đúng bản gốc.',
        action: 'PsiStatistics', columns: PSI_STATISTICS_COLUMNS,
        searchFields: [{ name: 'warehouseId', label: 'Mã kho' }, { name: 'ksjzsj', label: 'Bắt đầu kết chuyển', type: 'date' }, { name: 'jsjzsj', label: 'Kết thúc kết chuyển', type: 'date' }, { name: 'srm', label: 'Từ khóa vật tư', placeholder: 'Tên vật tư/Phiên âm' }],
      }} />
    </Shell>
  );
}
