import { Shell } from '@/components/Shell';
import { DepartmentCatalog } from '@/components/DepartmentCatalog';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/khoa — Danh mục khoa (dot-118 #129, lấp stub cũ).
 * Dữ liệu thật qua BFF /api/danh-muc/khoa ← BaseAPI 7001
 * `GetsysDepartList` (app-token His.NextJS → HIS.BaseAPI, BFF lọc theo
 * tổ chức của user). Chỉ đọc — thêm/sửa khoa chờ quyết mở khóa ghi #1.
 * Giới hạn thật: đối chiếu khoa HIS ↔ khoa lưu trữ bệnh án (MrDept —
 * GetPagintionList / GetDicDeptList / SubmitForm, DB MRMS nội bộ chỉ
 * MRMS Web 5232 đọc/ghi được) vẫn BLOCKED-NO-API, chưa hiển thị ở đây.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục khoa</h1>
      <p className="mt-1 mb-4 text-sm text-slate-600">
        Danh mục khoa/phòng của tổ chức (dữ liệu thật từ BaseAPI). Trang chỉ đọc — thêm/sửa khoa
        chờ quyết mở khóa ghi. Đối chiếu với khoa lưu trữ bệnh án (MrDept nội bộ) chưa kết nối
        được nên chưa hiển thị.
      </p>
      <DepartmentCatalog />
    </Shell>
  );
}
