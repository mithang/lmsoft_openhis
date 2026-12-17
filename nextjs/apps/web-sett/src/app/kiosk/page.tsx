import Link from 'next/link';
import { KioskShell } from '@/components/KioskShell';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kiosk — Màn hình chào kiosk tự phục vụ (tính năng #22, Sett dot-31,
 * nghiên cứu 2026-12-12 §3 #22 — pattern TSB Healthcare / Medbot Docs /
 * POSAIO / FPT eHospital).
 *
 * Màn hình khóa điều hướng: KHÔNG render Shell/menu nhân viên, chỉ 2 lựa
 * chọn kiosk + nút kết thúc phiên. Kiosk chạy dưới 1 phiên nhân viên đăng
 * nhập từ đầu ca (requireOperator như #2/#3) — bản công khai không cần
 * đăng nhập nhân viên cần quyết riêng về xác thực khách, chưa có quyết.
 * GIỚI HẠN THẬT (banner trong KioskShell): CHỈ tra cứu + in phiếu số chờ,
 * KHÔNG tự đăng ký khám mới, KHÔNG đổi trạng thái check-in.
 */
export default async function KioskPage() {
  await requireOperator();
  return (
    <KioskShell>
      <main data-testid="kiosk-home">
        <h1 className="text-center text-4xl font-bold text-slate-900">Kiosk tự phục vụ</h1>
        <p className="mt-2 text-center text-lg text-slate-600">
          Tra cứu số thứ tự chờ khám hoặc xem bảng hàng đợi — không cần xếp hàng ở quầy lễ tân.
        </p>
        <div className="mt-8 flex flex-col gap-4">
          <Link prefetch={false}
            href="/kiosk/tra-cuu"
            data-testid="kiosk-go-lookup"
            className="flex min-h-[96px] flex-col items-center justify-center rounded-lg bg-teal-700 px-6 py-5 text-center text-2xl font-bold text-white"
          >
            Tra cứu bằng mã thẻ
            <span className="mt-1 text-base font-normal text-teal-100">
              Quét mã thẻ / gõ số thẻ, số khám bệnh hoặc số nhập viện
            </span>
          </Link>
          <Link prefetch={false}
            href="/kiosk/hang-doi"
            data-testid="kiosk-go-queue"
            className="flex min-h-[96px] flex-col items-center justify-center rounded-lg border-2 border-teal-700 bg-white px-6 py-5 text-center text-2xl font-bold text-teal-800"
          >
            Xem bảng hàng đợi
            <span className="mt-1 text-base font-normal text-slate-600">
              Số thứ tự đang chờ khám theo khoa, tự làm mới mỗi 30 giây
            </span>
          </Link>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Kiosk tự trở về màn hình này sau 60 giây không chạm — mã tra cứu và kết quả sẽ bị xóa khỏi màn hình.
        </p>
      </main>
    </KioskShell>
  );
}
