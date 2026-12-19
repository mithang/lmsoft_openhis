import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { MedicineSearch } from '@/components/MedicineSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/danh-muc-thuoc — Danh mục thuốc (dot-81 #81).
 * Bảng thuốc qua BFF /api/danh-muc/thuoc ← WebAPI.Manage 8016 `GetMedicinePage`
 * (app-token PDS → API.Manage): tìm theo tên/mã, phân trang server-side, bấm 1
 * dòng → trang chi tiết. Chỉ đọc; không nút thêm/sửa/xóa thuốc (ghi, chờ quyết #1).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục thuốc (SysMedicineVVO): bảng thuốc có tìm kiếm theo tên/mã/mã vần, lọc theo mã dạng
        bào chế và phân trang phía máy chủ. Dữ liệu thật từ hệ thống gốc, chỉ đọc.
        Bấm “Xem chi tiết” để xem thông tin một thuốc.
      </p>
      <div className="mt-4">
        <MedicineSearch />
      </div>
      <BaseCrudClient config={{ title: "Quản trị danh mục thuốc", description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicine_GetGridJson', idField: 'ypId', fields: [{ name: 'ypCode', label: 'Mã thuốc' , required: true}, { name: 'ypmc', label: 'Tên thuốc' , required: true}, { name: 'py', label: 'Mã vần' , required: true}, { name: 'jx', label: 'Mã dạng bào chế' }, { name: 'bzdw', label: 'Đơn vị đóng gói' , required: true}, { name: 'lsj', label: 'Giá bán lẻ', type: 'number', step: 'any' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'dlCode', label: 'Nhóm lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }, { name: 'sfdlMc', label: 'Nhóm lớn', hideInForm: true }, { name: 'ypflMc', label: 'Phân loại', hideInForm: true }, { name: 'ypgg', label: 'Quy cách thuốc', required: true }, { name: 'jxmc', label: 'Dạng bào chế', hideInForm: true }, { name: 'jldw', label: 'Đơn vị liều', required: true }, { name: 'jl', label: 'Hệ số chuyển đổi liều', type: 'number', required: true }, { name: 'ybbz', label: 'Cờ BHYT', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }, { name: 'zfxz', label: 'Tính chất tự trả', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Tự trả' }, { value: '4', label: 'Loại A' }, { value: '5', label: 'Loại B' }, { value: '6', label: 'Loại C' }] }, { name: 'zycldw', label: 'Đơn vị nội trú', required: true }, { name: 'mzcldw', label: 'Đơn vị ngoại trú', required: true }, { name: 'isSynch', label: 'Trạng thái đồng bộ BHYT', hideInForm: true }, { name: 'jzlx', label: 'Loại ghi sổ khu bệnh', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Làm tròn theo ngày' }, { value: '2', label: 'Làm tròn theo lần' }] }, { name: 'jybz', label: 'Cờ thuốc cơ bản', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: 'Thuốc cơ bản quốc gia' }, { value: '2', label: 'Thuốc cơ bản bổ sung Quý An' }, { value: '3', label: 'Thuốc không cơ bản' }, { value: '4', label: 'Không thuộc các loại trên' }] }, { name: 'zbbz', label: 'Hình thức đấu thầu', type: 'select', hideInTable: true, dictCode: 'MedicineTenderMethod' }, { name: 'yptssx', label: 'Thuộc tính thuốc', type: 'select', hideInTable: true, dictCode: 'XT_YP_TSSX' }, { name: 'tsypbz', label: 'Cờ thuốc đặc biệt', type: 'select', hideInTable: true, dictCode: 'tsypbz' }, { name: 'zt', label: 'Trạng thái' }, { name: 'spm', label: 'Tên thương mại', hideInTable: true }, { name: 'pzwh', label: 'Số đăng ký', hideInTable: true }, { name: 'mrjl', label: 'Liều dùng mặc định', type: 'number', step: 'any', hideInTable: true }, { name: 'gjybdm', label: 'Mã BHYT quốc gia' }, { name: 'gjybmc', label: 'Tên BHYT quốc gia' }, { name: 'ybdm', label: 'Mã BHYT' }, { name: 'ybgg', label: 'Quy cách BHYT', hideInTable: true }, { name: 'zfbl', label: 'Tỷ lệ tự trả', type: 'number', step: 'any' }, { name: 'bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }, { name: 'pfj', label: 'Giá bán buôn', type: 'number', step: 'any', hideInTable: true }, { name: 'zxdw', label: 'Đơn vị nhỏ nhất', hideInTable: true }, { name: 'zycls', label: 'Số lượng lẻ nội trú', type: 'number', step: 'any' }, { name: 'mzcls', label: 'Số lượng lẻ ngoại trú', type: 'number', step: 'any' }, { name: 'bzs', label: 'Hệ số chuyển đổi kho thuốc', type: 'number', step: 'any', hideInTable: true }, { name: 'dcxl', label: 'Giới hạn một lần', type: 'number', step: 'any', hideInTable: true }, { name: 'mbxl', label: 'Giới hạn bệnh mạn tính', type: 'number', step: 'any', hideInTable: true }, { name: 'djdw', label: 'Đơn vị định giá', hideInForm: true }, { name: 'ypbzdm', label: 'Mã đóng gói thuốc', hideInForm: true }, { name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', hideInForm: true, options: [{ value: '0', label: 'Chung' }, { value: '1', label: 'Ngoại trú' }, { value: '2', label: 'Nội trú' }] }, { name: 'cxjje', label: 'Giá trần BHYT', type: 'number', step: 'any', hideInForm: true }, { name: 'ycmc', label: 'Tên nhà sản xuất' }, { name: 'kcyjz', label: 'Giá trị cảnh báo tồn kho', type: 'number', step: '1', hideInTable: true }], formAction: 'SysMedicine_GetFormJson', submitAction: 'SysMedicine_SubmitForm', pharmacyEmpowerment: true, note: "(tải lên BHYT ngoài) không mở ở cổng mới — giữ chặn." }} />
    </Shell>
  );
}
