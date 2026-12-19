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
      <BaseCrudClient config={{ title: "Thuốc (danh mục)", description: "Mục thuốc: tra cứu thuốc, thông tin nổi (giá/BHYT), ủy quyền khoa dược và cách dùng. tải BHYT bị chặn cứng — không bao giờ gọi như kiểm tra. Dữ liệu thật từ hệ thống gốc — đọc/ghi đúng thao tác gốc.", listAction: 'SysMedicine_GetGridJson', idField: 'ypId', fields: [{ name: 'ypCode', label: 'Mã thuốc' , required: true}, { name: 'ypmc', label: 'Tên thuốc' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'jx', label: 'Mã dạng bào chế' }, { name: 'bzdw', label: 'Đơn vị đóng gói' , required: true}, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'dlCode', label: 'Nhóm lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'sfdlMc', label: 'Nhóm lớn', hideInForm: true }, { name: 'ypflMc', label: 'Phân loại', hideInForm: true }, { name: 'ypgg', label: 'Quy cách thuốc', required: true }, { name: 'jxmc', label: 'Dạng bào chế', hideInForm: true }, { name: 'jldw', label: 'Đơn vị liều', required: true }, { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'zycldw', label: 'Đơn vị nội trú', required: true }, { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }, { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }, { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }, { name: 'zbbz', label: 'Hình thức đấu thầu', type: 'select', hideInTable: true, dictCode: 'MedicineTenderMethod' }, { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, dictCode: 'XT_YP_TSSX' }, { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, dictCode: 'tsypbz' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicine_GetFormJson', submitAction: 'SysMedicine_SubmitForm', pharmacyEmpowerment: true, note: "(tải lên BHYT ngoài) không mở ở cổng mới — giữ chặn." }} />
    </Shell>
  );
}
