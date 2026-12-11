import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Cấu hình toàn cục (SysGlobalConfig/Index + Form).
 * Dữ liệu gốc: SysGlobalConfig/GetGridJson + GetFormJson + SubmitForm → ISysGlobalConfigRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Cấu hình toàn cục"
      intro="Tham số cấu hình toàn hệ thống (SysGlobalConfig): mã + tên + giá trị + ghi chú. Các portal khác đọc các tham số này lúc chạy."
      controller="SysGlobalConfig"
      kind="BLOCKED-NO-API"
      endpoint="SysGlobalConfig/GetGridJson + GetFormJson + SubmitForm → ISysGlobalConfigRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Code', label: 'Mã cấu hình', placeholder: 'Mã duy nhất' },
          { name: 'Name', label: 'Tên cấu hình', placeholder: 'Tên hiển thị' },
          { name: 'Value', label: 'Giá trị', placeholder: 'Giá trị tham số' },
          { name: 'Memo', label: 'Ghi chú', placeholder: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu cấu hình"
      gridCaption="Danh sách cấu hình toàn cục"
    />
  );
}
