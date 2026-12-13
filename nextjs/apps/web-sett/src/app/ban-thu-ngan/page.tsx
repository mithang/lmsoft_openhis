import { Shell } from '@/components/Shell';
import { CashierDesk } from '@/components/CashierDesk';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /ban-thu-ngan — Bàn thu ngân ngoại trú (#41, dot-36).
 * Dữ liệu THẬT qua BFF mới /api/sett/cashier-desk (Sett.API 7002:
 * hàng đợi + reg-record ghf/zlf + Y028 cờ nợ theo mzh, CHỈ ĐỌC).
 *
 * KHÁC trang /thu-ngan-ngoai-tru (OutpatCharge — thu phí ghi, đang chặn
 * BLOCKED-NO-API vì chưa có API ghi): trang này là bàn làm việc CHỈ TRA CỨU
 * cho thu ngân ca trực — nhìn một màn hình biết ai còn đơn chưa trả trước
 * khi bệnh nhân ra về; bấm cờ nợ thì sang /tra-cuu-thu-phi xem chi tiết đơn.
 */
export default async function Page() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Bàn thu ngân ngoại trú</h1>
      <p className="mt-1 text-sm text-slate-600">
        Ca chờ khám hôm nay kèm phí khám đã trả và cờ đơn chưa thanh toán — thu ngân nhìn một màn hình biết ai còn
        nợ trước khi bệnh nhân ra về. Chỉ tra cứu, chưa mở thu phí/thanh toán (khác trang Thu ngân ngoại trú —
        OutpatCharge — đang chặn vì chưa có API ghi).
      </p>
      <CashierDesk />
    </Shell>
  );
}
