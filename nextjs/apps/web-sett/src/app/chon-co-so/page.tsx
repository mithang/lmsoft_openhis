import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';
import { formatTextValue } from '@/lib/money';
import { resolveTopOrganizeId } from '@/lib/catalog';
import { resolveOrgChooseState } from '@/lib/org-choose';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * Sett CÓ view UserOrgChoose.cshtml riêng (Views/Home/UserOrgChoose.cshtml).
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc (SwithOrg), và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất
 * (UALoginPre đã xóa) nên SwithOrg là BLOCKED-NO-API — xem ROUTE-INVENTORY.md.
 * dot-2234 (partial-fix186, mẫu web-emr dot-2230/web-cis dot-2231/web-or
 * dot-2232/web-pds dot-2233): lỗi tải OrgList không còn bị catch-trả-rỗng
 * nuốt thành rỗng giả rồi vẫn khẳng định "chỉ có một cơ sở"; rỗng thật []
 * và nhiều cơ sở đều nói đúng sự thật (xem lib/org-choose.ts đối chiếu
 * spec .NET; khóa khớp resolveTopOrganizeId của web-sett giữ nguyên,
 * không fallback orgs[0] từ dot-1651).
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgResult = await getOrgList(operator).then(
    (orgs) => ({ orgs, loadError: false }),
    () => ({ orgs: [] as Awaited<ReturnType<typeof getOrgList>>, loadError: true }),
  );
  const currentOrgId = resolveTopOrganizeId(operator);
  const state = resolveOrgChooseState(orgResult.orgs, currentOrgId, orgResult.loadError);
  const org = state.org;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản{state.kind === 'single' ? ' (hệ thống chỉ trả một cơ sở cho tài khoản này)' : ''}.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Mã tổ chức:</dt>
            <dd className="min-w-0 break-all">{formatTextValue(currentOrgId)}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd>{formatTextValue(org?.name)}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            <dd>{formatTextValue(operator.userCode)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600" role={state.kind === 'load-error' ? 'alert' : undefined}>
          {state.note}
        </p>
      </div>
    </Shell>
  );
}
