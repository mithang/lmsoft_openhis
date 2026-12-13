import { Shell } from '@/components/Shell';
import { UpcomingAppointments } from '@/components/UpcomingAppointments';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /lich-kham-sap-toi — Lịch khám sắp tới + nhắc hẹn (chỉ xem), tính năng
 * #10 (nghiên cứu 2026-12-12 §3 #10). ROUTE MỚI: danh sách lịch khám sắp tới
 * của một bệnh nhân — ngày/giờ, khoa, bác sĩ, số thứ tự, trạng thái — gần
 * nhất lên đầu, để tự kiểm tra thay vì gọi điện hỏi lễ tân.
 * Dữ liệu THẬT qua CHỈ 1 BFF đã wire (registration, Sett.API 7002, không
 * cần JWT); lọc ghsj tương lai ở phía client (2 pha như /lich-su-kham).
 *
 * BỔ SUNG dot-34 — mục "Lịch hẹn đã đặt — sổ đặt lịch" qua BookingESB
 * Y021 (CHỈ ĐỌC — user duyệt 2026-12-12 ~17:01 ICT): nguồn đúng cho lịch
 * hẹn của bệnh nhân (mz_gh_book), tra theo số thẻ từ hồ sơ đăng ký vừa
 * tra. Nội dung đăng ký chờ khám GIỮ NGUYÊN (Y021 không thay thế được nó:
 * demo mz_gh_book 0 dòng nên mục Y021 rỗng thật).
 *
 * Bản nội bộ cho lễ tân/thu ngân/bác sĩ (session nhân viên qua
 * requireOperator). Bản công khai cho bệnh nhân tự xem cần quyết riêng về
 * xác thực khách — chưa có quyết nên không làm ở đây.
 * Demo chỉ có 1 lần đăng ký chờ khám duy nhất (mzh 2410120860003, ghsj
 * 2024-10-12 — ĐÃ QUA) nên danh sách sắp tới trên demo RỖNG THẬT — hiển
 * thị đúng trạng thái rỗng + giải thích vì sao rỗng, không bịa lịch khám
 * tương lai (logic lọc chứng minh bằng unit test fixture ghsj 2030-01-15).
 * Nhắc hẹn tự động SMS/email/push BỊ CHẶN (sett-reminder: không endpoint
 * gửi tin) + hủy/đổi lịch là ghi (sett-register BLOCKED-NO-API) — chỉ
 * panel chặn thật, không nút giả.
 */
export default async function LichKhamSapToiPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialCode = typeof sp.code === 'string' ? sp.code : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Lịch khám sắp tới</h1>
      <p className="mt-1 text-sm text-slate-600">
        Danh sách lịch khám sắp tới của một bệnh nhân — ngày/giờ, khoa, bác sĩ, số thứ tự, trạng thái — gần nhất lên
        đầu. Chỉ xem lịch: nhắc hẹn tự động và hủy/đổi lịch chưa được mở (xem trạng thái chặn thật ở cuối trang).
      </p>
      <UpcomingAppointments initialCode={initialCode} />
    </Shell>
  );
}
