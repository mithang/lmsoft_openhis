import { Shell } from '@/components/Shell';
import { DoctorSchedule } from '@/components/DoctorSchedule';
import { BlockedActionForm } from '@/components/BlockedActionForm';
import { BlockedPanel } from '@/components/BlockedPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dat-lich-kham — Đặt lịch khám.
 * Gốc .NET: OutBookController.
 *
 * MỚI (dot-34): mục "Lịch trực bác sĩ" qua BookingESB Y009 (CHỈ ĐỌC —
 * user duyệt 2026-12-12 ~16:53 ICT) — xem lịch trực theo khoa/bác sĩ/ngày.
 * Đặt lịch thật (Y022) là ghi — VẪN CHẶN, không làm: form đặt lịch bên
 * dưới giữ nguyên trạng thái chặn thật, không gửi dữ liệu đi đâu.
 * Demo TRỐNG THẬT ở lịch trực (lịch toàn 2024, đã qua).
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đặt lịch khám</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đặt lịch hẹn khám ngoại trú theo khoa, ngày hẹn và bác sĩ (OutBook). Xem lịch trực bác sĩ trước khi đặt — đặt
        lịch thật chưa được mở (xem trạng thái chặn thật bên dưới).
      </p>
      <DoctorSchedule />
      <div className="mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Đặt lịch hẹn — trạng thái chặn thật</h2>
        <p className="mt-1 text-sm text-slate-600">
          Đặt lịch hẹn là hành động ghi (BookingESB Y022) nên chưa được mở — form dưới đây chỉ hiển thị trạng thái
          chặn thật, không gửi dữ liệu đi đâu.
        </p>
      </div>
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Chưa tải được dữ liệu"
        endpoint="DB Sett nội bộ — OutBook (đặt lịch hẹn khám) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
      />
      <BlockedActionForm
        fields={[{"name": "xm", "label": "Họ tên bệnh nhân (xm)", "type": "text"}, {"name": "mzh", "label": "Số khám bệnh (mzh)", "type": "text"}, {"name": "yyrq", "label": "Ngày hẹn (yyrq)", "type": "date"}, {"name": "ks", "label": "Khoa khám (ks)", "type": "text"}]}
        submitLabel="Tìm lịch hẹn"
        kind="BLOCKED-NO-API"
        endpoint="DB Sett nội bộ — OutBook (đặt lịch hẹn khám) (chỉ Sett Web 5221 đọc được)"
        unlock="Chạy lại Sett Web 5221 (quyết RAM/shed) hoặc thêm endpoint viện phí vào Sett.API 7002."
        hint="Form nhập đúng tên field gốc .NET; submit chỉ hiển thị trạng thái chặn thật, không gửi dữ liệu đi đâu."
      />
    </Shell>
  );
}
