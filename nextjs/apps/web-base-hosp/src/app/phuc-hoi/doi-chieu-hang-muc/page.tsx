import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Đối chiếu hạng mục (RehabChargeItemComparison).
 * Dữ liệu gốc: RehabChargeItemComparison/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Đối chiếu hạng mục"
      intro="Đối chiếu hạng mục phục hồi (SysRehabChargeItemComparison): liên hệ hạng mục phục hồi với hạng mục hệ thống."
      controller="RehabChargeItemComparison"
      kind="BLOCKED-NO-API"
      endpoint="RehabChargeItemComparison/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "kfsfxmName", label: "Tên hạng mục phục hồi", placeholder: "Tên hạng mục phục hồi" },
          { name: "xtsfxmName", label: "Tên hạng mục hệ thống", placeholder: "Tên hạng mục hệ thống" },
          { name: "kfsfxmCode", label: "Mã phục hồi", placeholder: "Mã phục hồi" },
          { name: "xtsfxmCode", label: "Mã hệ thống", placeholder: "Mã hệ thống" },
          { name: "zt", label: "Trạng thái", placeholder: "Trạng thái" }]}
      submitLabel="Lưu đối chiếu"
      gridCaption="Danh sách đối chiếu hạng mục"
    />
  );
}
