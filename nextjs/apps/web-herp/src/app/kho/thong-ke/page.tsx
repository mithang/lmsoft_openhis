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
 * warehouseId giữ phẳng ở request base; dot-1540 chọn kho từ
 * CurrentUserKfList (kfId/kfName, tự chọn kho đầu = kho hiện tại
 * gốc) thay nhập GUID tay, đổi kho nạp lại mốc kết chuyển của
 * đúng kho (optionsDependsOn).
 * dot-1431: ksjzsj/jsjzsj không nhập ô date yyyy-mm-dd nữa (qc/qm gốc
 * exact-match CONVERT(VARCHAR(19),jzsj,120)=@kssj/@jssj nên ngày
 * trần không khớp mốc nào) — select nạp mốc kết chuyển thật như
 * ddlKSSJ/ddlJSSJ gốc: CarryLsjzDate (GetlsjzDateTime: SelectVo
 * value=text=jzsj 'yyyy-MM-dd HH:mm:ss', mới nhất trước) và
 * CarryJzJssjDate (cùng danh sách, backend chèn ''/'Hiện tại' đầu —
 * jsjzsj rỗng qm lấy tồn hiện tại). Tự chọn mốc bắt đầu đầu tiên +
 * tải lưới; guard bắt đầu<kết thúc như btn_search gốc.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Thống kê nhập–xuất–tồn', description: 'Thống kê PSI theo kho/kỳ — đúng bản gốc.',
        action: 'PsiStatistics', columns: PSI_STATISTICS_COLUMNS,
        searchFields: [{ name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName', optionsEmptyLabel: 'Kho hiện tại (mặc định)', optionsAutoSelectFirst: true }, { name: 'ksjzsj', label: 'Thời gian bắt đầu', type: 'select', optionsAction: 'CarryLsjzDate', optionsValueKey: 'value', optionsTextKey: 'text', optionsEmptyLabel: '— Chọn mốc kết chuyển —', optionsAutoSelectFirst: true, optionsDependsOn: 'warehouseId' }, { name: 'jsjzsj', label: 'Thời gian kết thúc', type: 'select', optionsAction: 'CarryJzJssjDate', optionsValueKey: 'value', optionsTextKey: 'text', optionsEmptyLabel: 'Hiện tại', optionsDependsOn: 'warehouseId' }, { name: 'srm', label: 'Từ khóa vật tư', placeholder: 'Tên vật tư/Phiên âm' }],
        searchRangeGuard: { startField: 'ksjzsj', endField: 'jsjzsj', message: 'Thời gian kết thúc kết chuyển phải lớn hơn kỳ sổ bắt đầu' },
      }} />
    </Shell>
  );
}
