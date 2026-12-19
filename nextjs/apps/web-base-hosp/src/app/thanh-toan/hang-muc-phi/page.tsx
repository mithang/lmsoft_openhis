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
      <BaseCrudClient config={{ title: "Hạng mục phí", description: "Hạng mục phí: danh mục hạng mục thu phí + đơn giá + tỷ lệ tự trả. tải BHYT bị chặn cứng — không bao giờ gọi như kiểm tra. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysChargeItem_GetGridJson', idField: 'sfxmId', fields: [{ name: 'sfxmmc', label: 'Tên hạng mục' , required: true}, { name: 'sfxmCode', label: 'Mã hạng mục' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'ssdj', label: 'Cấp phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Phẫu thuật cấp 1' }, { value: '2', label: 'Phẫu thuật cấp 2' }, { value: '3', label: 'Phẫu thuật cấp 3' }, { value: '4', label: 'Phẫu thuật cấp 4' }] }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any' }, { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' , required: true}, { name: 'dw', label: 'Đơn vị' , required: true}, { name: 'dwjls', label: 'Số lượng đơn vị', type: 'number', step: '1' }, { name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'sfdlmc', label: 'Nhóm thu phí lớn', hideInForm: true }, { name: 'badlCode', label: 'Nhóm thu phí lớn của bệnh án', type: 'select', hideInTable: true, optionsAction: 'SysMedicalRecordChargeCategory_GetListSelectJson', optionsValueField: 'dlCode', optionsLabelField: 'dlmc' }, { name: 'zxks', label: 'Khoa thực hiện mặc định', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true }, { name: 'sqlx', label: 'Loại đăng ký', type: 'select', hideInTable: true, dictCode: 'ExamTypeID' }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }, { name: 'jjcl', label: 'Chiến lược tính giá', type: 'select', required: true, defaultValue: '2', hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Theo thời lượng' }, { value: '2', label: 'Theo số lượng' }, { value: '3', label: 'Theo diện tích' }] }, { name: 'ssbz', label: 'Cờ thực hiện', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'tsbz', label: 'Cờ đặc biệt', type: 'checkbox', defaultValue: '0', hideInTable: true }, { name: 'sfbz', label: 'Cờ thu phí', type: 'checkbox', defaultValue: '1', hideInTable: true }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm', note: "(BHYT ngoài) không mở ở cổng mới — giữ chặn. Tỉ lệ BHYT sửa ở mục bên dưới.", rowActions: [{ label: 'Bật hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }, showWhen: [{ field: 'zt', notEquals: '1' }] }, { label: 'Tắt hiệu lực', action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=0' }, showWhen: [{ field: 'zt', equals: '1' }] }] }} />
      <ChargeItemYbblForm />
    </Shell>
  );
}
