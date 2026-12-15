import { Shell } from '@/components/Shell';
import { DoctorSchedule } from '@/components/DoctorSchedule';
import { SettParityPanel } from '@/components/SettParityPanel';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /dat-lich-kham — Đặt lịch khám.
 * Gốc .NET: OutBookController.
 *
 * MỚI (dot-34): mục "Lịch trực bác sĩ" qua BookingESB Y009 (CHỈ ĐỌC —
 * user duyệt 2026-12-12 ~16:53 ICT) — xem lịch trực theo khoa/bác sĩ/ngày.
 * Đặt lịch thật (Y022) là ghi — VẪN CHẶN, không làm: ghi đặt lịch chờ quyết methodcode #138, action trả lỗi rõ, không ghi.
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
      {/* dot-158: OutBook đọc thật mz_gh_book/mz_ghpb_config/mz_ghpb_date;
          ghi đặt/hủy lịch chờ quyết methodcode #138 — action trả lỗi rõ. */}
      <SettParityPanel sections={[
        { title: 'Lịch hẹn đã đặt (mz_gh_book)', action: 'OutBook_GetPagintionList', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Họ tên/mzh/thẻ' }],
          columns: [{ key: 'BookId', label: 'Mã hẹn' }, { key: 'xm', label: 'Bệnh nhân' }, { key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, { key: 'OutDate', label: 'Ngày hẹn' }, { key: 'Period', label: 'Buổi' }, { key: 'yyzt', label: 'Trạng thái' }] },
        { title: 'Cấu hình lịch trực (mz_ghpb_config)', action: 'OutBook_getArrangeInfo', autoLoad: true,
          fields: [{ name: 'keyword', label: 'Khoa/bác sĩ' }],
          columns: [{ key: 'ghpbId', label: 'Mã lịch' }, { key: 'ks', label: 'Khoa' }, { key: 'ys', label: 'Bác sĩ' }, { key: 'ghlx', label: 'Loại' }, { key: 'pbdesc', label: 'Mô tả' }] },
        { title: 'Ngày trực theo lịch (mz_ghpb_date)', action: 'OutBook_getDateInfo',
          fields: [{ name: 'ghpbId', label: 'Mã lịch (ghpbId)' }],
          columns: [{ key: 'ghpbId', label: 'Mã lịch' }, { key: 'Weekddname', label: 'Thứ' }, { key: 'Period', label: 'Buổi' }, { key: 'TotalNum', label: 'Tổng số' }, { key: 'IsBook', label: 'Cho đặt' }] },
        { title: 'Đặt lịch ghi (chờ quyết #138)', action: 'OutBook_PatBookGh',
          fields: [{ name: 'xm', label: 'Họ tên' }, { name: 'ks', label: 'Khoa' }, { name: 'OutDate', label: 'Ngày hẹn', type: 'date' }],
          columns: [{ key: 'BookId', label: 'Mã hẹn' }], submitLabel: 'Đặt lịch' },
      ]} />
    </Shell>
  );
}
