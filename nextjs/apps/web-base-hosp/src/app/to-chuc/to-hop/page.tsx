import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Tổ hợp (mẫu gộp) (Combination).
 * Dữ liệu gốc: Combination/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Tổ hợp (mẫu gộp)"
      intro="Mẫu gộp tổ hợp (SysCombination): danh sách thuốc/vật tư/hạng mục để gộp thành mẫu dùng chung (thuốc–BHYT, vật tư, hạng mục)."
      controller="Combination"
      kind="BLOCKED-NO-API"
      endpoint="Combination/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Lưu tổ hợp"
      gridCaption="Danh sách tổ hợp"
      formNote="Controller gốc không có Form.cshtml — chỉ có các trang Index/materialIndex/projectIndex (danh sách thuốc/vật tư/hạng mục để gộp mẫu) + các action lưu SaveYpYb/SaveYpcl/SaveYpxm."
    />
  );
}
