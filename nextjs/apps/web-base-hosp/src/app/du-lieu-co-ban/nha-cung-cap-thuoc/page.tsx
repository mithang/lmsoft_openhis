import { Shell } from '@/components/Shell';
import { BaseCrudClient } from '@/components/BaseCrudClient';
import { SupplierSearch } from '@/components/SupplierSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /du-lieu-co-ban/nha-cung-cap-thuoc — Nhà cung cấp thuốc (dot-77 #70).
 * Danh mục NCC qua BFF /api/hosp/suppliers ← HOSP.API 5333 `MedicineSupplier/Query`
 * (token GUID tài khoản dịch vụ). Bảng NCC có tìm kiếm + phân trang; bấm 1 NCC →
 * trang chi tiết. Chỉ đọc; không nút thêm/sửa NCC, không đặt hàng (ghi, chờ quyết #1).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Nhà cung cấp thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục nhà cung cấp thuốc (SysMedicineSupplier): bảng NCC có tìm kiếm theo tên/mã/mã vần và phân
        trang. Dữ liệu thật từ hệ thống gốc, chỉ đọc. Bấm “Xem chi tiết” để xem thông tin một nhà
        cung cấp.
      </p>
      <div className="mt-4">
        <SupplierSearch />
      </div>
      <BaseCrudClient config={{ title: "Quản trị nhà cung cấp thuốc", keywordPlaceholder: 'Tên/Mã/Mã đầu chữ', description: "Đọc/ghi thật qua API gốc, đúng thao tác của hệ thống Base gốc. Phần đọc phía trên giữ nguyên.", listAction: 'MedicineSupplier_GetGridJson', idField: 'gysId', fields: [{ name: 'gysCode', label: 'Mã nhà cung cấp' , required: true}, { name: 'gysmc', label: 'Tên nhà cung cấp' , required: true}, { name: 'py', label: 'Mã đầu chữ' , required: true}, { name: 'Lxr', label: 'Người liên hệ' }, { name: 'Lxdh', label: 'Điện thoại' , required: true}, { name: 'Dz', label: 'Địa chỉ' , required: true}, { name: 'px', label: 'Thứ tự', type: 'number', step: '1' }, { name: 'zt', label: 'Trạng thái' }, { name: 'Bz', label: 'Ghi chú', type: 'textarea', hideInTable: true }, { name: 'CreatorCode', label: 'Người tạo', hideInForm: true }, { name: 'CreateTime', label: 'Thời gian tạo', hideInForm: true }, { name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }, { name: 'LastModifyTime', label: 'Thời gian sửa cuối', hideInForm: true }], formAction: 'MedicineSupplier_GetFormJson', submitAction: 'MedicineSupplier_SubmitForm' }} />
    </Shell>
  );
}
