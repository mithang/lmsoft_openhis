import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { ChargeItemYbblForm } from '@/components/BaseDot160Tools';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Hạng mục phí (SysChargeItem) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Hạng mục phí</h1>
      <BaseCrudClient config={{ title: "Hạng mục phí", description: "Hạng mục phí (SysChargeItem): danh mục hạng mục thu phí + đơn giá + tỷ lệ tự trả. YibaoUploadApi tải BHYT là HARD-BAN — không bao giờ gọi như probe. Dữ liệu thật qua BaseController (SysChargeItem) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', fields: [{ name: 'sfxmmc', label: 'Tên hạng mục' }, { name: 'sfxmCode', label: 'Mã hạng mục' }, { name: 'trSSDJ', label: 'Đơn giá' }, { name: 'py', label: 'Mã vần' }, { name: 'ssdj', label: 'Đơn giá chuẩn' }, { name: 'zfbl', label: 'Tỷ lệ tự trả' }, { name: 'dj', label: 'Đơn giá' }, { name: 'dw', label: 'Đơn vị' }, { name: 'dwjls', label: 'Số lượng đơn vị' }, { name: 'sfdlCode', label: 'Mã phân loại phí' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "YibaoUploadApi (BHYT ngoài) không mở ở portal mới — giữ chặn. Tỉ lệ BHYT (SaveYbblValue) sửa ở mục bên dưới.", rowActions: [{ label: 'Đổi trạng thái', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId' }, promptField: { name: 'zt', label: 'Trạng thái mới (1/0)' } }] }} />
      <ChargeItemYbblForm />
    </Shell>
  );
}
