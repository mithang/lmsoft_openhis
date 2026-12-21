import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';
import { sessionOrgCode } from '@/lib/session-org';
import { resolveOrgChooseState } from '@/lib/org-choose';
import { displayText } from '@/lib/text-normalize';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * CIS CÓ view UserOrgChoose.cshtml riêng (Views/Home/UserOrgChoose.cshtml) — giống PDS.
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc, và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất.
 * dot-2231 (partial-fix183, mẫu web-emr dot-2230): lỗi tải danh sách
 * cơ sở không còn bị catch-trả-rỗng nuốt thành rỗng giả rồi vẫn khẳng
 * định "chỉ có một cơ sở"; rỗng thật [] và nhiều cơ sở đều nói đúng sự
 * thật, khớp phiên giữ resolver chặt dot-1519/1527 (xem
 * lib/org-choose.ts đối chiếu spec .NET và khác biệt với web-emr).
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgResult = await getOrgList(operator).then(
    (orgs) => ({ orgs, loadError: false }),
    () => ({ orgs: [] as Awaited<ReturnType<typeof getOrgList>>, loadError: true }),
  );
  // dot-1519: resolver chung exact-trước như phiếu nhiệt độ (dot-1511);
  // bỏ find(organizeId||topOrganizeId) ?? tổ-chức-đầu từng hiện tên tổ chức
  // con đứng trước gốc, hoặc tổ chức đầu danh sách khi không khớp.
  // dot-2231: resolveOrgChooseState phân biệt lỗi tải/rỗng thật/không
  // khớp/một/nhiều cơ sở, vẫn ủy quyền khớp cho resolver dot-1519.
  const state = resolveOrgChooseState(orgResult.orgs, operator, orgResult.loadError);
  const orgName = state.orgName;
  return (
    <Shell userCode={(operator.userCode ?? '').trim() || (operator.userName ?? '').trim()}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản{state.kind === 'single' ? ' (hệ thống chỉ trả một cơ sở cho tài khoản này)' : ''}.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Mã tổ chức:</dt>
            <dd>{displayText(sessionOrgCode(operator))}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd>{orgName ?? '— (chưa xác định được từ dữ liệu trả về)'}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            <dd>{displayText(operator.userCode)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600" role={state.kind === 'load-error' ? 'alert' : undefined}>
          {state.note}
        </p>
      </div>
    </Shell>
  );
}
