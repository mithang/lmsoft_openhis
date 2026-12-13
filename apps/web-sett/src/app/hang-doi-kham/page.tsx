import { Shell } from '@/components/Shell';
import { QueueBoard } from '@/components/QueueBoard';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /hang-doi-kham — Bảng hàng đợi khám ngoại trú trực tiếp (tính năng #3).
 * Dữ liệu THẬT qua BFF đã có /api/sett/registration (Sett.API 7002
 * OutPatientRegistrationQuery, không cần JWT): nhóm theo khoa (ksmc), số thứ
 * tự (queno), tên bệnh nhân, bác sĩ, giờ đăng ký, trạng thái (mjzbz).
 * Tự làm mới 30 giây + nút "Làm mới ngay" (kiểu Oracle Patient Queue
 * Refresh Now) + tìm nhanh theo tên/mã (keyword). "Gọi số" chỉ hiển thị
 * cục bộ, không ghi DB (sett-register BLOCKED-NO-API).
 * Xuất CSV (tính năng #28, dot-19): nút "Xuất CSV" trong QueueBoard, chỉ
 * các dòng đang hiển thị (đã lọc), thuần client-side, chống công thức ẩn.
 * Lọc theo khoa (tính năng #34, dot-28): ?khoa=<tên khoa> từ bảng
 * /khoa-dang-kham -> QueueBoard nhận initialDept, lọc client-side sau
 * khi fetch (cùng với lọc keyword); không có ?khoa= thì không lọc.
 */
export default async function HangDoiKhamPage({
  searchParams,
}: {
  searchParams: Promise<{ khoa?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialDept = typeof sp.khoa === 'string' ? sp.khoa : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bảng hàng đợi khám ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Màn hình phòng chờ: hàng đợi theo khoa, số thứ tự lớn, tự làm mới mỗi 30 giây. Dữ liệu thật từ
        Sett.API — không có số giả, không có bệnh nhân giả.
      </p>
      <QueueBoard initialDept={initialDept} />
    </Shell>
  );
}
