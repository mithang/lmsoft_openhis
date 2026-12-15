import { Shell } from '@/components/Shell';
import { CisWorkspace } from '@/components/CisWorkspace';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /vat-ly-tri-lieu — Vật lý trị liệu / Phục hồi chức năng.
 * Gốc .NET: RehabController — chỉ 2 action GetSfxmZxksSelectJson(2) tra khoa
 * thực hiện (zxks) qua IDoctorserviceDmnService; không có đăng ký/theo dõi
 * buổi trị liệu trong controller gốc. dot-161 nối đúng method gốc đó.
 */
export default async function VatLyTriLieuPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Vật lý trị liệu / Phục hồi chức năng</h1>
      <p className="mt-1 text-sm text-slate-600">
        Khoa thực hiện phục hồi chức năng (zxks) — dữ liệu thật từ method gốc
        RehabController.GetSfxmZxksSelectJson. Controller gốc chỉ có tra cứu khoa
        thực hiện, không có đăng ký buổi trị liệu.
      </p>
      <CisWorkspace slug="vat-ly-tri-lieu" />
    </Shell>
  );
}
