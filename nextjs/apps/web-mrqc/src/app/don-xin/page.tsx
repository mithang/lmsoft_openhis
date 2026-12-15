import { Shell } from '@/components/Shell';
import { DonXinClient } from '@/components/DonXinClient';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /don-xin — Đơn xin bệnh án (Apply/Index gốc, dot-143): danh sách thật
 * GetBlApplyList qua MRQC.API, phê duyệt thật ApprovalApply (Manage
 * ModifyApplyApprove + cập nhật trạng thái cục bộ).
 */
export default async function ApplyPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Đơn xin bệnh án</h1>
      <p className="mt-1 text-sm text-slate-600">
        Đơn đăng ký hồ sơ kiểm soát chất lượng — lọc theo trạng thái, chọn đơn chưa phê duyệt rồi
        bấm phê duyệt. Dữ liệu thật từ MRQC.API (cổng 5320) và WebAPI.Manage (cổng 8016).
      </p>
      <DonXinClient />
    </Shell>
  );
}
