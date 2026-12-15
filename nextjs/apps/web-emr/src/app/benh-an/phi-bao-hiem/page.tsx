import { Shell } from '@/components/Shell';
import { PatientInsuranceFeeView } from '@/components/PatientFeeViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phi-bao-hiem — Thông tin phí bảo hiểm (dot-160 nối thật).
 * Đối tượng BHYT (Sett zy_brjbxx.brxz/xt_brxz) + quyết toán zy_js
 * (jzfy BHYT trả, zffy tự trả) qua EMR.API GetPatientInsuranceFee.
 * Lưu ý: MainFYInfo gốc là phụ lục bệnh án (nhiễm khuẩn/kháng sinh),
 * không phải tiền BHYT — trang này hiển thị phí BHYT thật từ Sett.
 */
export default async function FYInfoPage({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string }>;
}) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin phí bảo hiểm</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đối tượng bảo hiểm y tế và các lần quyết toán: tổng tiền, BHYT chi trả, tự trả, tiền mặt — chỉ đọc từ Sett.
      </p>
      <PatientInsuranceFeeView initialZyh={zyh} />
    </Shell>
  );
}
