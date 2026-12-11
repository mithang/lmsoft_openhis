import { MasterDataPage } from '@/components/MasterDataPage';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Chứng hậu Đông y (SysTCMSyndrome/Index + Form).
 * Dữ liệu gốc: SysTCMSyndrome/GetGridJson + GetFormJson + SubmitForm → ISysTCMSyndromeRepo (Base Web 5238) — BLOCKED-NO-API (xem ROUTE-INVENTORY.md).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <MasterDataPage
      userCode={operator.userCode ?? operator.userName ?? ''}
      title="Chứng hậu Đông y"
      intro="Chứng hậu Đông y (SysTCMSyndrome): mã + tên chứng hậu theo y học cổ truyền."
      controller="SysTCMSyndrome"
      kind="BLOCKED-NO-API"
      endpoint="SysTCMSyndrome/GetGridJson + GetFormJson + SubmitForm → ISysTCMSyndromeRepo (Base Web 5238)"
      unlock="Dữ liệu nằm trong DB qua repository/domain service của Base Web .NET 5238, không có endpoint API cho BFF. Cần thêm endpoint (BaseAPI hoặc API riêng) hoặc giữ trang này ở bản .NET."
      fields={[
          { name: 'zhCode', label: 'Mã chứng hậu', placeholder: 'Mã duy nhất' },
          { name: 'zhmc', label: 'Tên chứng hậu', placeholder: 'Tên hiển thị' },
          { name: 'py', label: 'Mã vần', placeholder: 'Mã pinyin/vần' },
          { name: 'wb', label: 'Mã ngũ bút', placeholder: 'Mã Wubi' },
          { name: 'px', label: 'Thứ tự', placeholder: 'Số thứ tự hiển thị' },
          { name: 'zt', label: 'Trạng thái', placeholder: '1 = đang dùng, 0 = vô hiệu' },
      ]}
      submitLabel="Lưu chứng hậu"
      gridCaption="Danh sách chứng hậu Đông y"
    />
  );
}
