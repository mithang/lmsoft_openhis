import { KioskShell } from '@/components/KioskShell';
import { QueueBoard } from '@/components/QueueBoard';
import { parseIdleSeconds } from '@/lib/kiosk';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kiosk/hang-doi — Bảng hàng đợi kiosk (tính năng #22, Sett dot-31).
 * QueueBoard ở chế độ kiosk: ẨN panel gọi số (thao tác nhân viên), ẨN nút
 * Xuất CSV, ẨN ô tìm nhanh theo tên, tên BN đã che, mỗi dòng có nút "In
 * phiếu số chờ". Giữ tự làm mới 30 giây + lọc ?khoa= (dot-28). Không Shell,
 * không link ra trang nội bộ. Timeout tự reset chỉnh qua ?idle=<giây>
 * (10–300, ngoài khoảng → 60).
 */
export default async function KioskHangDoiPage({
  searchParams,
}: {
  searchParams: Promise<{ khoa?: string; idle?: string }>;
}) {
  await requireOperator();
  const sp = await searchParams;
  const initialDept = typeof sp.khoa === 'string' ? sp.khoa : '';
  const idleSeconds = parseIdleSeconds(typeof sp.idle === 'string' ? sp.idle : null);
  return (
    <KioskShell idleSeconds={idleSeconds}>
      <main data-testid="kiosk-queue-page">
        <h1 className="text-3xl font-bold text-slate-900">Bảng hàng đợi khám</h1>
        <p className="mt-1 text-base text-slate-600">
          Số thứ tự đang chờ khám — tên bệnh nhân đã che, tự làm mới mỗi 30 giây.
        </p>
        <QueueBoard initialDept={initialDept} kiosk />
      </main>
    </KioskShell>
  );
}
