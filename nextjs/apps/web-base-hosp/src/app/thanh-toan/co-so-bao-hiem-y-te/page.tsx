import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cơ sở dữ liệu BHYT (GzybBaseInfo).
 * Dữ liệu gốc: GzybBaseInfo/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cơ sở dữ liệu BHYT"
      intro="Cơ sở dữ liệu BHYT (SysGzybBaseInfo): danh mục BHYT + đối chiếu mã (SaveCodeConstrast)."
      controller="GzybBaseInfo"
      kind="BLOCKED-NO-API"
      endpoint="GzybBaseInfo/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Lưu đối chiếu mã"
      gridCaption="Danh mục BHYT"
      formNote="Controller gốc chỉ có Index + MedicalInsuranceCatalogue (xem danh mục BHYT) + SaveCodeConstrast (lưu đối chiếu mã) — không có Form thêm/sửa."
    />
  );
}
