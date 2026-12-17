import { Shell } from '@/components/Shell';
import { AppCard } from '@his-next/ui-web';
import { requireOperator } from '@/lib/require-operator';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId trong session).
 * Gốc .NET: SwithOrg chỉ chấp nhận đổi về đúng org hiện tại, đổi sang org
 * khác trả lỗi tường minh — trang này hiển thị org thật từ session, không
 * cho chọn org khác.
 */
export default async function ChooseOrgPage() {
  const operator = await requireOperator();
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Triển khai đơn cơ sở: hệ thống hiện chỉ có một cơ sở y tế. Trang này hiển thị cơ sở đang
        dùng (lấy từ phiên đăng nhập đã verify qua CheckPwd) — không có cơ sở khác để chọn.
      </p>
      <div className="mt-4">
        <AppCard title="Cơ sở y tế đang dùng" subtitle="Tổ chức cấp trên từ phiên đăng nhập">
          <dl className="text-sm">
            <div className="flex flex-wrap gap-1">
              <dt className="font-semibold">Mã tổ chức:</dt>
              <dd>{operator.topOrganizeId ?? '—'}</dd>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              <dt className="font-semibold">Người dùng:</dt>
              <dd>
                {operator.userName ?? operator.userCode ?? '—'}
                {operator.userCode ? ` (${operator.userCode})` : ''}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-slate-600">
            Đổi sang cơ sở khác không khả dụng trong triển khai đơn cơ sở này (đúng hành vi gốc
            Home/SwithOrg: chỉ chấp nhận đúng org hiện tại, org khác trả lỗi).
          </p>
        </AppCard>
      </div>
    </Shell>
  );
}
