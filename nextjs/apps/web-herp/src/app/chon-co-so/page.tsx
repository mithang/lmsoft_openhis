import { friendlyErrorMessage } from '@his-next/i18n';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { fetchOrgsData } from '@/lib/orgs';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg + KfChange).
 * Dữ liệu thật qua BFF /api/orgs (OrgList + BuildLoginStatusOpr bằng JWT theo
 * user thật, dot-58 #63) — đã probe sống 2026-12-13:
 * - Org hiện tại: organizeId = topOrganizeId từ OperatorModel.
 * - Tên org: OrgList gồm cả tổ chức gốc từ dot-166 (trước đây mặc định chỉ
 *   trả tổ chức con nên demo đơn cơ sở nhận []) — hiện tên thật, không hardcode.
 * - Tổ chức con: OrgList trừ tổ chức gốc; demo chỉ 1 cơ sở nên không có
 *   lựa chọn chuyển đổi.
 * - KHÔNG có nút "Đổi cơ sở": chuỗi đổi context đã probe FAIL — envelope
 *   OrganizeId bị API bỏ qua hoàn toàn, SwithOrg 8/9 portal là stub đơn-org
 *   trả lỗi với mọi org khác, và demo không có org đích hợp lệ (zt=1 +
 *   dòng staff gắn user). Nút đổi sẽ là nút chết nên không render.
 */
export default async function OrgChoosePage() {
  const operator = await requireOperator();
  let data: Awaited<ReturnType<typeof fetchOrgsData>> | null = null;
  let loadError: string | null = null;
  try {
    data = await fetchOrgsData(operator);
  } catch (e) {
    loadError = friendlyErrorMessage(e, 'Lỗi máy chủ');
  }
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản — dữ liệu thật từ BaseAPI (OrgList + BuildLoginStatusOpr).
      </p>

      {loadError ? (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-4" data-testid="orgs-error">
          <p className="text-sm font-semibold text-red-800">Không tải được danh sách tổ chức thật</p>
          <p className="mt-1 text-sm text-red-700">{loadError}</p>
          <p className="mt-1 text-sm text-red-700">Thử tải lại trang; nếu lỗi còn tiếp diễn, kiểm tra BaseAPI (7001) và AuthCenter (8015).</p>
        </div>
      ) : data ? (
        <>
          <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
            <h2 className="text-base font-semibold text-slate-900">Cơ sở hiện tại</h2>
            <dl className="mt-2 text-sm">
              <div className="flex flex-wrap gap-1">
                <dt className="font-semibold">Mã tổ chức:</dt>
                <dd>{data.currentOrganizeId ?? '—'}</dd>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <dt className="font-semibold">Mã tổ chức gốc:</dt>
                <dd>{data.topOrganizeId ?? '—'}</dd>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <dt className="font-semibold">Tên cơ sở:</dt>
                <dd>{data.orgs.find((o) => o.organizeId === data.topOrganizeId)?.name ?? data.orgs[0]?.name ?? '—'}</dd>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <dt className="font-semibold">Tài khoản:</dt>
                <dd>{operator.userCode ?? '—'}</dd>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <dt className="font-semibold">Cần chọn tổ chức:</dt>
                <dd>{data.needChooseOrgFlag ? 'Có' : 'Không'}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-slate-600">
              Tên cơ sở tra qua BaseAPI OrgList (gồm tổ chức gốc, dot-166). Không dùng tên hardcode.
            </p>
          </div>

          <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="child-orgs">
            <h2 className="text-base font-semibold text-slate-900">Tổ chức con</h2>
            {data.orgs.filter((o) => o.organizeId !== data.topOrganizeId).length === 0 ? (
              <>
                <p className="mt-2 text-sm text-slate-700">Không có tổ chức con.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Đây là dữ liệu thật, không phải lỗi: bản demo chỉ có một cơ sở đang hoạt động
                  (duy nhất 1 tổ chức đang dùng), nên không có lựa chọn chuyển đổi nào.
                </p>
              </>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.orgs.filter((o) => o.organizeId !== data.topOrganizeId).map((org) => (
                  <li key={org.organizeId ?? org.code ?? org.name ?? 'org'} className="rounded border border-slate-200 p-3 text-sm" data-testid="child-org-item">
                    <span className="font-semibold">{org.name ?? org.code ?? '—'}</span>
                    <span className="block text-slate-600">Mã: {org.organizeId ?? '—'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4" data-testid="org-switch-note">
            <h2 className="text-base font-semibold text-amber-900">Vì sao không có nút đổi cơ sở</h2>
            <p className="mt-1 text-sm text-amber-800">
              Chuyển sang cơ sở khác chưa làm được trên bản demo này (đã kiểm chứng trực tiếp ngày 2026-12-13):
              BaseAPI bỏ qua OrganizeId mới gửi kèm khi lấy trạng thái đăng nhập, cổng đổi cơ sở của portal chỉ
              chấp nhận đúng cơ sở hiện tại, và demo không có cơ sở đích nào khác đang hoạt động gắn với tài khoản
              này. Muốn đổi cơ sở thật cần thêm cổng API nhận cơ sở mới + tạo cơ sở con và gắn tài khoản với cơ sở đó.
            </p>
          </div>
        </>
      ) : null}
    </Shell>
  );
}
