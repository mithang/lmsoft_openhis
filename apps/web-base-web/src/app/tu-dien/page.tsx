import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Quản lý từ điển (ItemsData/Index + Form).
 * Dữ liệu gốc: ItemsData/GetGridJson + GetFormJson + SubmitForm → ISysItemsRepository / ISysItemsDetailRepository (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Quản lý từ điển"
      intro="Từ điển hệ thống (SysItems/SysItemsDetail): danh sách loại từ điển + chi tiết từng loại — dùng chung cho toàn hệ thống (mã lỗi, nhóm lớn, quốc tịch...). Trang gốc .NET có cây loại từ điển + grid chi tiết."
      controller="ItemsData"
      kind="BLOCKED-NO-API"
      endpoint="ItemsData/GetGridJson + GetFormJson + SubmitForm → ISysItemsRepository / ISysItemsDetailRepository (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'Code', label: 'Mã từ điển', placeholder: 'VD: YPJX' },
          { name: 'Name', label: 'Tên từ điển', placeholder: 'Tên hiển thị' },
          { name: 'Description', label: 'Mô tả', placeholder: 'Ghi chú' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu từ điển"
      gridCaption="Danh sách chi tiết từ điển"
    />
  );
}
