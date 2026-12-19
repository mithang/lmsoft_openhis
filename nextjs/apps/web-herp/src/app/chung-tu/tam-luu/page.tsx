import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CHUNG_TU_DETAIL_COLUMNS, CHUNG_TU_TEMPORARY_COLUMNS, herpReceiptDjlxFromQuery } from '@/lib/chung-tu';

export const dynamic = 'force-dynamic';

/** chung-tu/tam-luu — Chứng từ tạm lưu (dot-146; dot-160 xóa tạm lưu đúng MyTemporaryCrkdj gốc). */
export default async function Page({ searchParams }: {
  searchParams: Promise<{ djlx?: string | string[] }>;
}) {
  const operator = await requireOperator();
  // dot-1658 đúng MyTemporaryCrkdj.cshtml gốc: getSearchPostData
  // luôn gửi shzt=Temporary(4), txtStartDate hôm nay 00:00,
  // txtEndDate hôm nay+1 giờ (ô date + BFF jssj cuối ngày),
  // ddlDJLX chỉ Wbrk=1 mặc định 1, ô deliveryNo/fph/pdh. Trước
  // đây trang không có ô tìm kiếm và không gửi shzt nên SQL
  // auditState<>'4' hiện chứng từ KHÔNG tạm lưu.
  // dot-1663 fix-forward verify dot-1658: gốc MyTemporary gọi
  // SelectReceiptMainInfo?from=approval (không phải
  // 'temporary') nên alldjlx theo cấp kho + điều kiện kho
  // kiểu approval; from='temporary' cũ rơi nhánh mặc định
  // alldjlx 1..5,7 + (ckkf OR rkkf), chọn djlx Tất cả hiện
  // thêm tạm lưu djlx 7/phía kho xuất mà gốc không hiện.
  // dot-1672: querystring djlx gốc MyTemporaryCrkdj — dropdown
  // chỉ Wbrk=1 nên chỉ djlx=1 hợp lệ mới kssj=1970-01-01.
  const djlxQuery = herpReceiptDjlxFromQuery(
    (await searchParams).djlx, [{ value: '1' }],
  );
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Chứng từ tạm lưu', description: 'Chứng từ của tôi đang tạm lưu, xóa tạm lưu — đúng bản gốc.',
        action: 'ReceiptMain', fixedParams: { from: 'approval', shzt: '4' }, idField: 'crkId',
        searchFields: [
          { name: 'deliveryNo', label: 'Số phiếu giao hàng', placeholder: 'Số phiếu giao hàng' },
          { name: 'kssj', label: 'Từ ngày', type: 'date', defaultValue: djlxQuery ? '1970-01-01' : today }, { name: 'jssj', label: 'Đến ngày', type: 'date', defaultValue: today },
          { name: 'fph', label: 'Số hóa đơn' },
          { name: 'pdh', label: 'Số phiếu' },
          { name: 'djlx', label: 'Loại phiếu', type: 'select', defaultValue: '1', optionsEmptyLabel: 'Tất cả', options: [{ value: '1', label: 'Nhập kho ngoài' }] },
        ],
        columns: CHUNG_TU_TEMPORARY_COLUMNS,
        detailAction: 'ReceiptDetail', detailParam: 'crkId',
        detailColumns: CHUNG_TU_DETAIL_COLUMNS,
        detailRowActions: [{
          label: 'Cập nhật số hóa đơn', action: 'UpdateReceiptFph',
          params: { crkmxId: 'crkmxId' },
          promptField: { name: 'fph', label: 'Số hóa đơn', required: true },
          visibleWhenEmptyField: 'fph',
        }],
        rowActions: [{
          label: 'Xóa tạm lưu', action: 'DeleteTemporaryCrkdj',
          nestedParams: { key: 'dto', params: { djId: 'crkId', djlx: 'djlx', shzt: '=' }, numberParams: ['djId', 'djlx'] },
          confirm: 'Xóa chứng từ tạm lưu này?',
        }],
      }} />
    </Shell>
  );
}
