import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phân loại phí phục hồi (RehabChargeClassification/Index + Form).
 * Dữ liệu gốc: RehabChargeClassification/GetRehabChargeClassificationList + GetFormJson + SubmitForm + DeleteForm → IRehabChargeClassificationRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Phân loại phí phục hồi"
      intro="Phân loại phí phục hồi chức năng (RehabChargeClassification): mã + tên + mã vần. Dùng để nhóm các khoản thu phục hồi."
      controller="RehabChargeClassification"
      kind="BLOCKED-NO-API"
      endpoint="RehabChargeClassification/GetRehabChargeClassificationList + GetFormJson + SubmitForm + DeleteForm → IRehabChargeClassificationRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Code', label: 'Mã phân loại', placeholder: 'Mã duy nhất' },
          { name: 'Name', label: 'Tên phân loại', placeholder: 'Tên hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu phân loại phí"
      gridCaption="Danh sách phân loại phí phục hồi"
    />
  );
}
