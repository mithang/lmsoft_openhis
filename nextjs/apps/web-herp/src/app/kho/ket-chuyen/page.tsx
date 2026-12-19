import { Shell } from '@/components/Shell';
import { HerpGridView } from '@/components/HerpViews';
import { requireOperator } from '@/lib/require-operator';
import { CARRY_OVER_COLUMNS } from '@/lib/kho-grid';

export const dynamic = 'force-dynamic';

/**
 * kho/ket-chuyen — Kết chuyển kho (dot-146: dữ liệu thật qua Herp.API
 * bọc logic gốc).
 * dot-1440: jzsj không nhập tay nữa — gốc StockCarryOver/Index chọn
 * mốc ở #lsjz bindSelect GetlsjzDateTime (id value, text text,
 * value=text=jzsj 'yyyy-MM-dd HH:mm:ss', mới nhất trước, rỗng thì
 * placeholder ''/'Vui lòng chọn lịch sử kết chuyển') rồi gửi
 * getSearchPostData {jzsj, keyWork}; SelectCarryOverDetail lọc
 * exact-match CONVERT(VARCHAR(19),jz.jzsj,120)=@jzsj nên datetime
 * nhập tay sai giây/không đủ giây không khớp mốc nào. Dùng lại cơ
 * chế optionsAction dot-1431: select nạp CarryLsjzDate (Herp.API bọc
 * GetlsjzDateTime(currentKf, OrganizeId)), value datetime nguyên văn,
 * tự chọn mốc đầu + tải lưới; lỗi nạp hiện thông báo tiếng Việt,
 * không bịa mốc. keyWork giữ phẳng đúng CarryOverDetailRequest
 * {jzsj,keyWork} (không bọc param như kiem-ke/thong-ke dot-1429).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <HerpGridView config={{
        title: 'Kết chuyển kho', description: 'Kết chuyển tồn kho kỳ — đúng bản gốc.',
        action: 'CarryOverDetail', columns: CARRY_OVER_COLUMNS,
        searchFields: [{ name: 'jzsj', label: 'Lịch sử kết chuyển', type: 'select', optionsAction: 'CarryLsjzDate', optionsValueKey: 'value', optionsTextKey: 'text', optionsEmptyLabel: '— Chọn mốc kết chuyển —', optionsAutoSelectFirst: true }, { name: 'keyWork', label: 'Từ khóa', placeholder: 'Tên vật tư/Phiên âm' }],
        toolbarActions: [
          { label: 'Lần kết chuyển cuối', action: 'LastCarryTime' },
          { label: 'Kết chuyển ngay', action: 'CarryOverProduct', confirm: 'Thực hiện kết chuyển kho? Thao tác này ghi dữ liệu kỳ mới.' },
        ],
      }} />
    </Shell>
  );
}
