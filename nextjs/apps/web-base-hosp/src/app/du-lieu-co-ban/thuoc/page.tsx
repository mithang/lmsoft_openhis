import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Thuốc (danh mục) (SysMedicine) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thuốc (danh mục)</h1>
      <BaseCrudClient config={{ title: "Thuốc (danh mục)", description: "Danh mục thuốc (SysMedicine): tra cứu thuốc, thông tin nổi (giá/BHYT), ủy quyền khoa dược và cách dùng. YibaoUploadApi tải BHYT là HARD-BAN — không bao giờ gọi như probe. Dữ liệu thật qua BaseController (SysMedicine) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysMedicine_GetGridJson', idField: 'ypId', fields: [{ name: 'ypCode', label: 'Mã thuốc' }, { name: 'ypmc', label: 'Tên thuốc' }, { name: 'py', label: 'Mã vần' }, { name: 'jx', label: 'Dạng bào chế' }, { name: 'bzdw', label: 'Đơn vị đóng gói' }, { name: 'lsj', label: 'Giá bán lẻ' }, { name: 'px', label: 'Thứ tự' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicine_GetFormJson', submitAction: 'SysMedicine_SubmitForm', note: "YibaoUploadApi (tải lên BHYT ngoài) không mở ở portal mới — giữ chặn." }} />
    </Shell>
  );
}
