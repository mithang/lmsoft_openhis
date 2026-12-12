import { Shell } from '@/components/Shell';
import { DeptWaitingBoard } from '@/components/DeptWaitingBoard';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /khoa-dang-kham — "Khoa đang khám hôm nay" (tính năng #34, đợt 4).
 * Route riêng (bản nội bộ, requireOperator) theo mẫu /so-tay-nhan-vien /
 * /thong-bao: bảng tra cứu độc lập có link đi/đến rõ ràng — bấm một khoa thì
 * sang /hang-doi-kham?khoa=<tên khoa> đã lọc theo khoa đó.
 * Dữ liệu THẬT qua BFF đã có /api/sett/registration (Sett.API 7002
 * OutPatientRegistrationQuery, không endpoint mới, không endpoint ghi).
 * Gom ksmc distinct từ hàng đợi #3: số ca chờ mỗi khoa + giờ đăng ký (ghsj)
 * sớm nhất. Tự làm mới 30 giây + nút "Làm mới ngay".
 */
export default async function KhoaDangKhamPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Khoa đang khám hôm nay</h1>
      <p className="mt-1 text-sm text-slate-600">
        Các khoa đang có bệnh nhân chờ khám lúc này — kèm số ca chờ và giờ đăng ký sớm nhất mỗi khoa.
        Bấm tên khoa để xem hàng đợi của khoa đó. Dữ liệu thật từ Sett.API — không có số giả.
      </p>
      <DeptWaitingBoard />
    </Shell>
  );
}
