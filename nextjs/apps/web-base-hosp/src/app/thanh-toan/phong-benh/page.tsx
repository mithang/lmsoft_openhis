import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * Phòng bệnh (SysWardRoom) — dot-147 Base parity: trang thật đọc/ghi qua BFF /api/base
 * ← BaseController trên HOSP.API (bọc controller gốc .NET Base), thay stub
 * MasterDataPage/BlockedPanel cũ. Không nút giả: action backend không phủ
 * thì không hiện (xem note trên trang nếu có).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Phòng bệnh</h1>
      <BaseCrudClient config={{ title: "Phòng bệnh", keywordPlaceholder: 'Số phòng/Mã phòng/Mã khu bệnh', description: "Phòng bệnh: danh mục phòng trong khu + khoa phụ trách. Dữ liệu thật qua API gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysWardRoom_GetGridJson', idField: 'bfId', fields: [{ name: 'bqCode', label: 'Khu bệnh', type: 'select', required: true, hideInTable: true, optionsAction: 'SysWardBed_GetWardBindSelect' }, { name: 'bqmc', label: 'Khu bệnh', hideInForm: true }, { name: 'bfNo', label: 'Số phòng' , required: true}, { name: 'bfCode', label: 'Mã phòng' , required: true}, { name: 'ksCode', label: 'Khoa', type: 'select', optionsAction: 'Department_GetTreeSelectJson', hideInTable: true }, { name: 'ksmc', label: 'Khoa', hideInForm: true }, { name: 'bz', label: 'Ghi chú', type: 'textarea' }, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'SysWardRoom_GetFormJson', submitAction: 'SysWardRoom_SubmitForm' }} />
    </Shell>
  );
}
