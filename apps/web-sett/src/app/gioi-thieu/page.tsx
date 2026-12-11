import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /gioi-thieu — Giới thiệu (trang tĩnh).
 * Gốc .NET: Sett không có action About riêng; trang này mô tả luồng viện phí
 * của portal (đăng ký → thu ngân → ghi sổ → quyết toán → bảo hiểm → báo cáo).
 * Không có dữ liệu động nên DONE — không cần BFF.
 */
export default async function AboutPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Giới thiệu — Kế toán viện phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Portal kế toán viện phí (Sett) — đăng ký khám, thu ngân ngoại trú, ghi sổ nội trú,
        quyết toán ra viện, xác nhận phí, bảo hiểm, tải lên DRG và báo cáo viện phí.
        Thiết kế theo chuẩn Epic Resolute / Cerner Revenue Cycle / Athenahealth Collector.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4">
        <h2 className="text-lg font-semibold text-slate-900">Luồng nghiệp vụ chính</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Đăng ký khám ngoại trú / đặt lịch hẹn (danh sách chờ khám thật qua Sett.API).</li>
          <li>Thu ngân ngoại trú: thu phí khám (ghf), phí điều trị (zlf); hoàn tiền; quyết toán ngày.</li>
          <li>Nội trú: nhập viện, ghi sổ phí điều trị, hoàn tiền, quyết toán ra viện.</li>
          <li>Xác nhận phí, phiếu điều trị, danh sách điều trị hoàn thành.</li>
          <li>Bảo hiểm thương mại / bảo hiểm y tế, tải lên DRG/JG.</li>
          <li>Thanh toán ví (MicroPay), tra cứu đơn hàng, báo cáo viện phí / báo cáo tháng.</li>
        </ol>
        <p className="mt-3 text-sm text-slate-600">
          Tiền tệ hiển thị theo vi-VN (dấu &apos;,&apos; thập phân, dấu &apos;.&apos; phân cách hàng nghìn).
          Dữ liệu nghiệp vụ đang chờ mở khóa (BLOCKED-JWT / BLOCKED-NO-API — xem từng trang),
          trừ đăng ký chờ khám / hồ sơ đăng ký / bệnh nhân nội trú / đơn hàng đã có dữ liệu thật
          qua Sett.API. Trang này chỉ mô tả luồng, không chứa số liệu.
        </p>
      </div>
    </Shell>
  );
}
