import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý tổ chức (Organize).
 * Dữ liệu gốc: Organize/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quản lý tổ chức"
      intro="Tổ chức / cơ sở khám chữa bệnh (SysOrganize): cây cơ sở + thông tin từng cơ sở. Trang gốc .NET có thêm trang chi tiết (Details) và trang ứng dụng của cơ sở (Applications). Deferred K10-03: lưới tổ chức bản .NET 0 dòng, chờ quyết BA/PM — không tự sửa logic .NET."
      controller="Organize"
      kind="BLOCKED-NO-API"
      endpoint="Organize/GetGridJson + GetFormJson + SubmitForm → repository/domain service (Base HOSP 5233)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base HOSP .NET 5233, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc HOSP.API) hoặc giữ trang này ở bản .NET."
      fields={[{ name: "ParentId", label: "Cơ sở cha", placeholder: "Cơ sở cha" },
          { name: "Name", label: "Tên cơ sở", placeholder: "Tên cơ sở" },
          { name: "ShortName", label: "Tên viết tắt", placeholder: "Tên viết tắt" },
          { name: "Code", label: "Mã cơ sở", placeholder: "Mã cơ sở" },
          { name: "gjjgdm", label: "Mã cơ quan", placeholder: "Mã cơ quan" },
          { name: "CategoryCode", label: "Loại cơ sở", placeholder: "Loại cơ sở" },
          { name: "ybxzqhCode", label: "Mã BHYT vùng", placeholder: "Mã BHYT vùng" },
          { name: "ybxzqhName", label: "Tên BHYT vùng", placeholder: "Tên BHYT vùng" },
          { name: "Email", label: "Email", placeholder: "Email" },
          { name: "TelePhone", label: "Điện thoại", placeholder: "Điện thoại" },
          { name: "Fax", label: "Fax", placeholder: "Fax" },
          { name: "WeChat", label: "WeChat", placeholder: "WeChat" }]}
      submitLabel="Lưu tổ chức"
      gridCaption="Danh sách tổ chức"
    />
  );
}
