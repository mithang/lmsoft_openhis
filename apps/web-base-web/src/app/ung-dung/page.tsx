import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Ứng dụng hệ thống (Application/Index + Form).
 * Dữ liệu gốc: Application/GetGridJson + GetFormJson + SubmitForm → ISysApplicationRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Ứng dụng hệ thống"
      intro="Ứng dụng đã đăng ký trong hệ thống (SysApplication): tên + host + trạng thái. Trang gốc .NET có thêm trang cơ sở được cấp quyền cho ứng dụng (Organizes). Không nhầm với GetRegAppList của BaseAPI (cần JWT) — đây là bảng SysApplication của Base Web."
      controller="Application"
      kind="BLOCKED-NO-API"
      endpoint="Application/GetGridJson + GetFormJson + SubmitForm → ISysApplicationRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Name', label: 'Tên ứng dụng', placeholder: 'Tên hiển thị' },
          { name: 'Host', label: 'Host', placeholder: 'VD: http://127.0.0.1:5238' },
          { name: 'Id', label: 'Id ứng dụng', placeholder: 'Khóa chính' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu ứng dụng"
      gridCaption="Danh sách ứng dụng hệ thống"
    />
  );
}
