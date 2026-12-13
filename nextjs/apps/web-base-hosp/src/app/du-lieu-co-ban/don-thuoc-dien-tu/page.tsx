import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đơn thuốc điện tử (SysMedicineElectronicPrescription).
 * Dữ liệu gốc: SysMedicineElectronicPrescription/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đơn thuốc điện tử"
      intro="Đơn thuốc điện tử (SysMedicineElectronicPrescription): tra cứu đơn thuốc điện tử theo mã thuốc/quốc gia."
      controller="SysMedicineElectronicPrescription"
      kind="BLOCKED-NO-API"
      endpoint="SysMedicineElectronicPrescription/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[]}
      submitLabel="Tra cứu đơn điện tử"
      gridCaption="Danh sách đơn thuốc điện tử"
      formNote="Controller gốc chỉ có Index + GetGridJson (lưới tra cứu đơn thuốc điện tử theo medListCodg/natDrugNo/genname/prodname) — không có Form thêm/sửa."
    />
  );
}
