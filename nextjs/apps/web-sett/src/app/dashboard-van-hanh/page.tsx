import { Shell } from '@/components/Shell';
import { AdminOpsDashboard } from '@/components/AdminOpsDashboard';
import { OpsDashboard } from '@/components/OpsDashboard';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dashboard-van-hanh — Bảng điều khiển vận hành / Command Center snapshot, tính
 * năng #11 (nghiên cứu 2026-12-12 §3 #11). ROUTE MỚI: chỉ đọc, không nút
 * ghi — ngoại trú (số ca chờ khám theo khoa/bác sĩ/trạng thái, giờ đăng ký
 * sớm/muộn nhất) + nội trú (BN đang nằm theo khu/buồng, phân bố số ngày
 * nằm, số đã xuất viện), tự cập nhật 60 giây + chế độ treo tường.
 * Dữ liệu THẬT qua CHỈ 2 BFF đã wire (registration + in-hos-patients,
 * Sett.API 7002, không cần JWT).
 *
 * Bản nội bộ cho lễ tân/thu ngân/bác sĩ (session nhân viên qua
 * requireOperator). Giới hạn thật ghi ngay trên giao diện: demo chỉ có
 * 1 ca chờ khám (mzh 2410120860003, Khoa Noi, 12/10/2024) + 1 BN nội trú
 * (zyh 01000, vào 16/10/2024, ra 24/10/2024, 8 ngày, đã xuất viện) nên
 * mọi số đều nhỏ là đúng dữ liệu thật. Không % lấp đầy/giường trống
 * (không endpoint giường trống), không doanh thu, không dự báo.
 * Xuất CSV (tính năng #28, dot-19): nút "Xuất CSV" trong OpsDashboard,
 * chỉ các dòng đang hiển thị, thuần client-side, chống công thức ẩn.
 *
 * Góc quản trị (tính năng #77, dot-79): section `AdminOpsDashboard` phía
 * dưới phần #11 — KPI tổng (mỗi KPI có "so với cái gì") + widget theo
 * khoa (chờ khám / đang nằm / đã ra viện; % lấp đầy LOẠI) + việc cần chú
 * ý (BN chờ lâu nhất + thuốc sắp hết hạn CHƯA CÓ DỮ LIỆU #82). BFF mới
 * /api/danh-muc/khoa|khu-benh|khu-theo-khoa (app-token AuthCenter, xem
 * lib/admin-ops.ts); tái dùng BFF registration / in-hos-patients /
 * reg-record?kh=10000 / drug-usage / drug-formulations.
 */
export default async function DashboardVanHanhPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảng điều khiển vận hành</h1>
      <p className="mt-1 text-sm text-slate-600">
        Ảnh chụp nhanh vận hành (Command Center bản chụp) — ngoại trú đang chờ khám và nội trú — từ dữ liệu thật của
        Sett.API, tự cập nhật mỗi 60 giây. Chỉ xem, không ghi.
      </p>
      <OpsDashboard />
      <AdminOpsDashboard />
    </Shell>
  );
}
