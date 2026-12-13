import { Shell } from '@/components/Shell';
import { ChargeItemCatalog } from '@/components/ChargeItemCatalog';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc/phi — Danh mục phí (dot-118 #129, lấp stub cũ).
 * Dữ liệu thật qua BFF /api/danh-muc/phi ← WebAPI.Manage 8016
 * `GetChargeItemPage` (app-token His.NextJS → API.Manage), phân trang
 * server-side + tìm kiếm. Chỉ đọc — thêm/sửa giá chờ quyết ghi #1.
 * Cùng mã phí có thể lặp nhiều dòng do join loại đại loại (dllx);
 * tên khoản phí chưa dịch hiển thị nguyên văn.
 * Giới hạn thật: danh mục phí trang đầu bệnh án (MrFee — GetPagintionList
 * / GetFeeOne / GetFeeTwo, DB MRMS nội bộ) vẫn BLOCKED-NO-API; trang này
 * hiển thị danh mục phí/giá dịch vụ HIS, không phải MrFee.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục phí</h1>
      <p className="mt-1 mb-4 text-sm text-slate-600">
        Danh mục phí / giá dịch vụ khám chữa bệnh (dữ liệu thật, phân trang phía máy chủ). Trang
        chỉ đọc — thêm/sửa giá chờ quyết mở khóa ghi. Cùng một mã phí có thể xuất hiện nhiều dòng
        theo loại đại loại (dllx); tên khoản phí chưa dịch được hiển thị nguyên văn. Phí trang
        đầu bệnh án (MrFee nội bộ) chưa kết nối được nên chưa hiển thị.
      </p>
      <ChargeItemCatalog />
    </Shell>
  );
}
