import { Shell } from '@/components/Shell';
import { BlockedPanel } from '@/components/BlockedPanel';
import { LisReportSearch } from '@/components/LisReportSearch';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /tra-cuu-xet-nghiem — Tra cứu báo cáo xét nghiệm.
 * Gốc .NET: không có controller riêng trong Sett Web (báo cáo xét nghiệm nằm
 * ở Sett.API PatientAnon). Tra cứu ở đây là DỮ LIỆU THẬT qua Sett.API 7002
 * (PatientLisReport + PatientLisReportDetail, không cần JWT — đã probe live
 * 2026-12-12: demo KHÔNG có báo cáo xét nghiệm nào, mzh 2410120860003 / kh
 * 10000 ngoại + nội trú đều 40004 "Không tìm thấy báo cáo xét nghiệm" — 0
 * dòng là kết quả đúng, trang hiển thị trạng thái rỗng thật, không bịa dòng).
 * Endpoint GHI tiền/thanh toán KHÔNG mở ở trang này.
 */
export default async function TraCuuXetNghiemPage({
  searchParams,
}: {
  searchParams: Promise<{ mzh?: string }>;
}) {
  const operator = await requireOperator();
  const sp = await searchParams;
  const initialMzh = typeof sp.mzh === 'string' ? sp.mzh : '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Tra cứu báo cáo xét nghiệm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Tra cứu báo cáo xét nghiệm thật từ Sett.API (PatientAnon/PatientLisReport + PatientLisReportDetail). Demo chưa
        có báo cáo xét nghiệm nào — không có báo cáo khớp là kết quả đúng.
      </p>
      <LisReportSearch initialMzh={initialMzh} />
      <BlockedPanel
        kind="BLOCKED-NO-API"
        title="Ghi tiền / thanh toán chưa mở"
        endpoint="Sett.API 7002 — POST api/OrderCenter/OrderCreate, PayOrder, PayOutpOrder, PayInHosOrder, LockerApply + BookingESB"
        unlock="Ghi đơn / thanh toán tiền thật qua Sett.API: cần quyết mở khóa ghi riêng — vòng này không gọi live."
      />
    </Shell>
  );
}
