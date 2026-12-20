import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';
import { plainCellText, operatorShellText } from '@/lib/or-lookup';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc, và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất.
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgs = await getOrgList(operator).catch(() => []);
  // dot-1750: bỏ fallback org đầu danh sách (gắn sai tên cơ sở khi không khớp);
  // khớp trim/không phân biệt hoa-thường theo topOrganizeId/organizeId session.
  const sessionOrgIds = [operator.topOrganizeId, operator.organizeId]
    .filter((o): o is string => typeof o === 'string' && o.trim() !== '')
    .map((o) => o.trim().toLowerCase());
  const org = orgs.find(
    (o) =>
      (o.organizeId && sessionOrgIds.includes(o.organizeId.trim().toLowerCase())) ||
      (o.topOrganizeId && sessionOrgIds.includes(o.topOrganizeId.trim().toLowerCase())),
  );
  return (
    <Shell userCode={operatorShellText(operator.userCode, operator.userName)}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản (đơn cơ sở — chỉ có một cơ sở trong triển khai này).
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd>{plainCellText(org?.name)}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            <dd>{plainCellText(operator.userCode)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600">
          Tên cơ sở tra từ hệ thống gốc. Chỉ có một cơ sở nên không có lựa chọn khác để chuyển đổi.
        </p>
      </div>
    </Shell>
  );
}
