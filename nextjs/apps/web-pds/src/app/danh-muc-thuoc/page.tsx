import { Shell } from '@/components/Shell';
import { MedicineSearch } from '@/components/MedicineSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /danh-muc-thuoc — Danh mục thuốc (dot-115 #127, lấp stub DB PDS nội bộ).
 * Bảng thuốc qua BFF /api/danh-muc/thuoc ← WebAPI.Manage 8016
 * `GetMedicinePage` (app-token PDS → API.Manage, probe-gate 2026-12-14
 * total 300): tìm theo tên/mã, lọc theo mã dạng bào chế (jx), phân trang
 * server-side, bấm 1 dòng → trang chi tiết. Chỉ đọc; thêm/sửa/xóa thuốc
 * là ghi, chờ quyết #1 — không nút giả.
 * Giới hạn trung thực: dạng bào chế chỉ có mã jx (không tên dạng — nguồn
 * drug-formulations dot-113 cũng chỉ có mã thô); nhà sản xuất hiển thị
 * đúng tên gốc (demo còn tiếng Trung chưa dịch); không giá trúng thầu/BHYT.
 */
export default async function MedicinePage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Danh mục thuốc</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh mục thuốc dùng trong bệnh viện: bảng thuốc có tìm kiếm theo tên/mã, lọc theo mã dạng
        bào chế (jx) và phân trang server-side. Dữ liệu thật từ WebAPI.Manage 8016 qua BFF, chỉ đọc.
        Bấm “Xem chi tiết” để xem thông tin một thuốc.
      </p>
      <div className="mt-4">
        <MedicineSearch />
      </div>
    </Shell>
  );
}
