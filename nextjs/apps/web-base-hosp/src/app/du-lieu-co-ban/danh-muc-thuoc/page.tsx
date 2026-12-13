import { Shell } from '@/components/Shell';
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
    </Shell>
  );
}
