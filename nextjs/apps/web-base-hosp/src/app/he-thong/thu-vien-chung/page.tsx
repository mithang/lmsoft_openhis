import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Thư viện dùng chung (CommonLibrary).
 * Dữ liệu gốc: CommonLibrary/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Thư viện dùng chung"
      intro="Thư viện dùng chung (SysCommonLibrary): thuốc/vật tư/hạng mục/tần suất dùng chung + đồng bộ dữ liệu (Sync/SyncYbyp)."
      controller="CommonLibrary"
      kind="BLOCKED-NO-API"
      endpoint="CommonLibrary/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Lưu thư viện"
      gridCaption="Danh mục thư viện dùng chung"
      formNote="Controller gốc không có Form.cshtml chung — các form con (ChargeItemForm, SysCommonMedicineAdd, SysCommonStuffAdd, SysCommonChargeCategoryForm, SysMedicalOrderFrequencyForm) không dùng name=/id= nên không trích được tên trường; có thêm Sync/SyncYbyp đồng bộ dữ liệu."
    />
  );
}
