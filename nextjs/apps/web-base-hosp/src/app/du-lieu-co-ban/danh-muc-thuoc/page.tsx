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
        bào chế (jx) và phân trang server-side. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc.
        Bấm “Xem chi tiết” để xem thông tin một thuốc.
      </p>
      <div className="mt-4">
        <MedicineSearch />
      </div>
      <BaseCrudClient config={{ title: "Quản trị danh mục thuốc", description: "Đọc/ghi thật qua BaseController (SysMedicine) trên HOSP.API, đúng action gốc .NET Base. Phần đọc phía trên giữ nguyên.", listAction: 'SysMedicine_GetGridJson', idField: 'ypId', fields: [{ name: 'ypCode', label: 'Mã thuốc' }, { name: 'ypmc', label: 'Tên thuốc' }, { name: 'py', label: 'Mã vần' }, { name: 'jx', label: 'Dạng bào chế' }, { name: 'bzdw', label: 'Đơn vị đóng gói' }, { name: 'lsj', label: 'Giá bán lẻ' }, { name: 'px', label: 'Thứ tự' }, { name: 'zt', label: 'Trạng thái' }], formAction: 'SysMedicine_GetFormJson', submitAction: 'SysMedicine_SubmitForm', note: "YibaoUploadApi (tải lên BHYT ngoài) không mở ở portal mới — giữ chặn." }} />
    </Shell>
  );
}
