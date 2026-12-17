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
      <BaseCrudClient config={{ title: "Hạng mục phí", description: "Hạng mục phí (SysChargeItem): danh mục hạng mục thu phí + đơn giá + tỷ lệ tự trả. YibaoUploadApi tải BHYT là HARD-BAN — không bao giờ gọi như probe. Dữ liệu thật qua BaseController (SysChargeItem) trên HOSP.API — đọc/ghi đúng action gốc.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', fields: [{ name: 'sfxmmc', label: 'Tên hạng mục' , required: true}, { name: 'sfxmCode', label: 'Mã hạng mục' , required: true}, { name: 'trSSDJ', label: 'Đơn giá' }, { name: 'py', label: 'Mã vần' , required: true}, { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any' }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true}, { name: 'dw', label: 'Đơn vị' , required: true}, { name: 'dwjls', label: 'Số lượng đơn vị', type: 'number', step: '1' }, { name: 'sfdlCode', label: 'Mã phân loại phí' , required: true}, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "YibaoUploadApi (BHYT ngoài) không mở ở portal mới — giữ chặn. Tỉ lệ BHYT (SaveYbblValue) sửa ở mục bên dưới.", rowActions: [{ label: 'Đổi trạng thái', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId' }, promptField: { name: 'zt', label: 'Trạng thái mới (1/0)' } }] }} />
      <ChargeItemYbblForm />
    </Shell>
  );
}
