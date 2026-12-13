import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Khoản thu phục hồi (RehabChargeItem/Index + Form).
 * Dữ liệu gốc: RehabChargeItem/GetRehabChargeItemList + GetFormJson + SubmitForm + DeleteForm → IRehabChargeItemRepo + IRehabilitationDmnService (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Khoản thu phục hồi"
      intro="Khoản thu phục hồi chức năng (RehabChargeItem): mã + tên + mã vần + phân loại phí gắn kèm (sfflCode)."
      controller="RehabChargeItem"
      kind="BLOCKED-NO-API"
      endpoint="RehabChargeItem/GetRehabChargeItemList + GetFormJson + SubmitForm + DeleteForm → IRehabChargeItemRepo + IRehabilitationDmnService (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Code', label: 'Mã khoản thu', placeholder: 'Mã duy nhất' },
          { name: 'Name', label: 'Tên khoản thu', placeholder: 'Tên hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'sfflCode', label: 'Mã phân loại phí', placeholder: 'Mã phân loại gắn kèm' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu khoản thu"
      gridCaption="Danh sách khoản thu phục hồi"
    />
  );
}
