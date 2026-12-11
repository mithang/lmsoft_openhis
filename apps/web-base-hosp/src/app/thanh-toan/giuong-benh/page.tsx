import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Giường bệnh (SysWardBed).
 * Dữ liệu gốc: SysWardBed/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Giường bệnh"
      intro="Giường bệnh (SysWardBed): danh mục giường trong phòng + cấp giường + phí giường."
      controller="SysWardBed"
      kind="BLOCKED-NO-API"
      endpoint="SysWardBed/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "OrganizeId", label: "Cơ sở", placeholder: "Cơ sở" },
          { name: "bqCode", label: "Mã khu", placeholder: "Mã khu" },
          { name: "bfCode", label: "Mã phòng", placeholder: "Mã phòng" },
          { name: "cwCode", label: "Mã giường", placeholder: "Mã giường" },
          { name: "cwmc", label: "Tên giường", placeholder: "Tên giường" },
          { name: "cwdj", label: "Cấp giường", placeholder: "Cấp giường" },
          { name: "jcbz", label: "Cờ giường", placeholder: "Cờ giường" },
          { name: "cwf", label: "Phí giường", placeholder: "Phí giường" },
          { name: "djyyjsf", label: "Phí y tế", placeholder: "Phí y tế" }]}
      submitLabel="Lưu giường bệnh"
      gridCaption="Danh sách giường bệnh"
    />
  );
}
