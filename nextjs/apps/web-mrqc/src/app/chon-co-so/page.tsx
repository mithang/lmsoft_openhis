import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { OrgSwitchList, type SwitchableOrg } from '@/components/OrgSwitchList';
import { requireOperator } from '@/lib/require-operator';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { getOrgList, getUserOrgList } from '@/lib/baseapi';
import { currentOrgOf } from '@/lib/current-org';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg,
 * mục 44/45).
 *
 * Vòng 18 S3: chuyển cơ sở thật. Danh sách chọn được lấy từ
 * backend theo liên kết nhân viên của chính tài khoản
 * (GetMedicalOrganizeListByUserId, mẫu gốc
 * GetMedicalOrganizeListByUserId) — không phải mọi cơ sở dưới
 * cơ sở gốc (OrgList chỉ còn dùng tra tên cơ sở hiện tại khi
 * cơ sở hiện tại không nằm trong danh sách chọn được, vd tài
 * khoản admin không liên kết nhân viên). Bấm chuyển gọi
 * POST /api/auth/switch-org: backend kiểm staff thuộc cơ sở
 * đích, dựng lại operator theo cơ sở đích (vai trò/khoa), BFF
 * cập nhật chính phiên hiện tại (organizeId = topOrganizeId =
 * cơ sở đích) nên envelope + dữ liệu mọi trang đi theo cơ sở
 * mới; phiên SSO .NET không bị đụng.
 *
 * Giữ các chốt trung thực vòng trước: lỗi tải danh sách không
 * bị nuốt thành "chỉ có một cơ sở"; cơ sở đầu danh sách không
 * bị trình bày là cơ sở hiện tại khi không khớp phiên; tên/mã
 * trắng coi như chưa xác định được.
 */
export const metadata: Metadata = {
  title: 'Chọn cơ sở y tế — MRQC | Viet HIS',
};

export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const [switchableResult, orgListResult] = await Promise.all([
    getUserOrgList(operator).then(
      (orgs) => ({ orgs, loadError: false }),
      () => ({ orgs: [] as Awaited<ReturnType<typeof getUserOrgList>>, loadError: true }),
    ),
    getOrgList(operator).then(
      (orgs) => ({ orgs, loadError: false }),
      () => ({ orgs: [] as Awaited<ReturnType<typeof getOrgList>>, loadError: true }),
    ),
  ]);

  // Phạm vi cơ sở hiện tại của phiên: topOrganizeId là trường
  // phạm vi dữ liệu/envelope hiện có (login đặt từ
  // Sys_User.TopOrganizeId; sau khi chuyển cơ sở cả hai trường
  // đều là cơ sở đích). Vòng 62 S1 (residual vòng 61): chuẩn hóa
  // như menu/qc route — top thật thắng, top trắng/vô hình/bẩn
  // không chặn organizeId thật, mã kẹp khoảng trắng chuẩn hóa
  // trước khi khớp; cả hai thiếu/trắng thì '' (chưa xác định
  // được cơ sở hiện tại, không bịa cơ sở đầu danh sách).
  const currentOrgId = normalizedUserOrganizeId(operator);
  const sameOrg = (id: string | null | undefined) =>
    !!id?.trim() && !!currentOrgId && id.trim().toLowerCase() === currentOrgId.toLowerCase();

  const seen = new Set<string>();
  const switchable: SwitchableOrg[] = [];
  for (const org of switchableResult.orgs) {
    const organizeId = org.organizeId?.trim();
    if (!organizeId || seen.has(organizeId.toLowerCase())) continue;
    seen.add(organizeId.toLowerCase());
    switchable.push({
      organizeId,
      name: org.name?.trim() ? org.name.trim() : '— (chưa xác định được tên cơ sở)',
      code: org.code?.trim() ? org.code.trim() : null,
      isCurrent: sameOrg(organizeId),
    });
  }

  const currentInSwitchable = switchable.find((o) => o.isCurrent);
  // Vòng 19 S4: khớp organizeId trước topOrganizeId như menu/
  // thông tin cá nhân (lib/current-org).
  const currentInOrgList = currentOrgOf(orgListResult.orgs, currentOrgId);
  const org = currentInSwitchable ?? currentInOrgList;
  const orgName = org?.name?.trim() ? org.name.trim() : undefined;
  const accountCode = operator.userCode?.trim() ? operator.userCode.trim() : undefined;

  const note = switchableResult.loadError
    ? 'Không tải được danh sách cơ sở tài khoản được chuyển tới từ hệ thống gốc nên chưa chuyển cơ sở được lúc này; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.'
    : switchable.length === 0
      ? 'Hệ thống gốc không trả cơ sở nào theo liên kết nhân viên của tài khoản này nên không có cơ sở để chuyển tới (tài khoản quản trị không liên kết nhân viên cũng thuộc trường hợp này).'
      : switchable.length === 1
        ? switchable[0].isCurrent
          ? 'Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.'
          : 'Hệ thống trả một cơ sở theo liên kết nhân viên của tài khoản này, khác cơ sở hiện tại của phiên; chọn “Chuyển đến cơ sở này” để làm việc tại cơ sở đó.'
        : `Hệ thống trả ${switchable.length} cơ sở theo liên kết nhân viên của tài khoản này. Chọn “Chuyển đến cơ sở này” để làm việc tại cơ sở đó; vai trò và khoa được nạp lại theo cơ sở đích.`;

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản
        {currentInSwitchable && switchable.length === 1
          ? ' (hệ thống chỉ trả một cơ sở cho tài khoản này)'
          : ''}
        .
      </p>
      <div className="mt-4 min-w-0 max-w-full rounded-md border border-slate-300 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{orgName ?? '— (chưa xác định được từ dữ liệu trả về)'}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            {/* MRQC r50 S2: tài khoản chưa xác định có fallback
                tiếng Việt có dấu như tên cơ sở ngay trên, không
                gạch trần. */}
            <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{accountCode ?? '— (chưa xác định được tài khoản)'}</dd>
          </div>
        </dl>
        <p className="mt-3 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-600" role={switchableResult.loadError ? 'alert' : undefined}>
          {note}
        </p>
        {/* MRQC r46 S2: lỗi tải danh sách cơ sở (getOrgList) trước
            đây bị nuốt — tên cơ sở hiện dấu gạch như dữ liệu
            trống. Nói rõ là lỗi tải, kèm liên kết tải lại thật
            thay vì chỉ bảo tải lại trang trong ghi chú. */}
        {orgListResult.loadError && !orgName ? (
          <p className="mt-2 min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-red-800" role="alert">
            Chưa tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; dấu gạch ở trên không có nghĩa là cơ sở không có tên.
          </p>
        ) : null}
        {switchableResult.loadError || orgListResult.loadError ? (
          <p className="mt-3">
            <a
              href="/chon-co-so"
              className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#003087] hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
            >
              Tải lại trang chọn cơ sở
            </a>
          </p>
        ) : null}
      </div>
      {switchable.length > 0 ? <OrgSwitchList orgs={switchable} /> : null}
    </Shell>
  );
}
