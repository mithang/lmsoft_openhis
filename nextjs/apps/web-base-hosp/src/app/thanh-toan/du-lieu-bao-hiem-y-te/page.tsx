import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Dữ liệu BHYT (DataMedicalInsurance).
 * Dữ liệu gốc: DataMedicalInsurance/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Dữ liệu BHYT"
      intro="Dữ liệu bảo hiểm y tế (SysDataMedicalInsurance): trang xem dữ liệu BHYT."
      controller="DataMedicalInsurance"
      kind="BLOCKED-NO-API"
      endpoint="DataMedicalInsurance/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Xem dữ liệu BHYT"
      gridCaption="Dữ liệu BHYT"
      formNote="Controller gốc chỉ có Index (trang xem dữ liệu BHYT) — không có Form thêm/sửa, không có action dữ liệu."
    />
  );
}
