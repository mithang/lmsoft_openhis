import { KioskShell } from '@/components/KioskShell';
import { KioskLookup } from '@/components/KioskLookup';
import { parseIdleSeconds } from '@/lib/kiosk';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /kiosk/tra-cuu — Tra cứu kiosk bằng mã quét/gõ (tính năng #22, Sett dot-31).
 * Đặt trên cổng tra cứu #2: gọi đúng lookupQuerySets(code) — 13 lần gọi
 * /api/sett/* đã wire, KHÔNG endpoint mới, KHÔNG endpoint ghi. Trên màn hình
 * công khai CHỈ hiện khối đăng ký chờ khám với tên đã che; chi tiết hồ sơ xem
 * tại quầy lễ tân. Không Shell, không link ra trang nội bộ. Timeout tự reset
 * chỉnh qua ?idle=<giây> (10–300, ngoài khoảng → 60).
 */
export default async function KioskTraCuuPage({
  searchParams,
}: {
  searchParams: Promise<{ idle?: string }>;
}) {
  await requireOperator();
  const sp = await searchParams;
  const idleSeconds = parseIdleSeconds(typeof sp.idle === 'string' ? sp.idle : null);
  return (
    <KioskShell idleSeconds={idleSeconds}>
      <main data-testid="kiosk-lookup-page">
        <h1 className="text-3xl font-bold text-slate-900">Tra cứu bằng mã thẻ</h1>
        <p className="mt-1 text-base text-slate-600">
          Quét mã thẻ bằng máy quét mã vạch hoặc camera, hoặc gõ mã bằng tay.
        </p>
        <div className="mt-4">
          <KioskLookup />
        </div>
      </main>
    </KioskShell>
  );
}
