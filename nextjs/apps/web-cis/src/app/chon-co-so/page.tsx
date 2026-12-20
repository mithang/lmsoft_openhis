import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';
import { resolveSessionOrgName, sessionOrgCode } from '@/lib/session-org';
import { displayText } from '@/lib/text-normalize';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * CIS CÓ view UserOrgChoose.cshtml riêng (Views/Home/UserOrgChoose.cshtml) — giống PDS.
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc, và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất.
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgs = await getOrgList(operator).catch(() => []);
  // dot-1519: resolver chung exact-trước như phiếu nhiệt độ (dot-1511);
  // bỏ find(organizeId||topOrganizeId) ?? tổ-chức-đầu từng hiện tên tổ chức
  // con đứng trước gốc, hoặc tổ chức đầu danh sách khi không khớp.
  const orgName = resolveSessionOrgName(orgs, operator);
  return (
    <Shell userCode={(operator.userCode ?? '').trim() || (operator.userName ?? '').trim()}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản (đơn cơ sở — chỉ có một cơ sở trong triển khai này).
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Mã tổ chức:</dt>
            <dd>{displayText(sessionOrgCode(operator))}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd>{orgName ?? '—'}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            <dd>{displayText(operator.userCode)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600">
          Tên cơ sở tra từ danh sách tổ chức của hệ thống gốc bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Chỉ có một cơ sở nên không có lựa chọn khác để chuyển đổi.
        </p>
      </div>
    </Shell>
  );
}
