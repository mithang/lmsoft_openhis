import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';
import { formatTextValue } from '@/lib/money';
import { pickOrganizeId, resolveTopOrganizeId } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * Sett CÓ view UserOrgChoose.cshtml riêng (Views/Home/UserOrgChoose.cshtml).
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc (SwithOrg), và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất
 * (UALoginPre đã xóa) nên SwithOrg là BLOCKED-NO-API — xem ROUTE-INVENTORY.md.
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgs = await getOrgList(operator).catch(() => []);
  const currentOrgId = resolveTopOrganizeId(operator);
  // dot-1651: không khớp mã session thì tên cơ sở là —, không lấy org đầu
  // tiên trong danh sách làm cơ sở hiện tại giả; khớp trim/không phân biệt hoa thường.
  const org = (Array.isArray(orgs) ? orgs : []).find(
    (o) =>
      currentOrgId !== '' &&
      [pickOrganizeId(o?.organizeId), pickOrganizeId(o?.topOrganizeId)].some(
        (id) => id !== '' && id.toLowerCase() === currentOrgId.toLowerCase(),
      ),
  );
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản (đơn cơ sở — chỉ có một cơ sở trong triển khai này).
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
        <p className="mt-3 text-sm text-slate-600">
          Tên cơ sở tra từ hệ thống gốc `OrgList` bằng mã truy cập dịch vụ (gồm cả tổ chức gốc). Chỉ có một cơ sở nên không có lựa chọn khác để chuyển đổi.
        </p>
      </div>
    </Shell>
  );
}
