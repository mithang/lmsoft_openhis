import { Shell } from '@/components/Shell';
import { PatientFeeView } from '@/components/PatientFeeViews';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /benh-an/phi — Thông tin phí (dot-160 nối thật).
 * Gốc .NET: MRHomePage/MainFeeInfo + GetFormJsonFee
 * (GetMainRecordZyFeeDetail) qua EMR.API GetPatientFeeDetail.
 */
export default async function FeeInfoPage({
  searchParams,
}: {
  searchParams: Promise<{ zyh?: string }>;
}) {
  const operator = await requireOperator();
  const zyh = (await searchParams).zyh ?? '';
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Thông tin phí</h1>
      <p className="mt-1 text-sm text-slate-600">
        Viện phí điều trị theo khoản mục trên trang bìa bệnh án (MainFeeInfo / GetFormJsonFee gốc), chỉ đọc.
      </p>
      <PatientFeeView initialZyh={zyh} />
    </Shell>
  );
}
