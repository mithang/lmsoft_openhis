import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { requireOperator } from '@/lib/require-operator';
import { getOrgList } from '@/lib/baseapi';

export const dynamic = 'force-dynamic';

/**
 * /chon-co-so — Chọn cơ sở y tế (Home/UserOrgChoose + SwithOrg).
 * Triển khai đơn cơ sở: chỉ 1 org hiện tại (TopOrganizeId từ session đã verify
 * qua CheckPwd). Không cho chọn org khác — đổi sang org khác trả lỗi tường minh
 * ở bản gốc, và đa cơ sở đầy đủ nằm trong Framework nhị phân đã mất.
 * dot-1592: lỗi tải danh sách cơ sở không còn bị nuốt thành danh sách rỗng
 * rồi vẫn khẳng định "chỉ có một cơ sở"; cơ sở đầu danh sách không còn bị
 * trình bày là cơ sở hiện tại khi không khớp phiên; hệ thống trả nhiều cơ
 * sở thì nói đúng số lượng và việc trang này chưa hỗ trợ chuyển đổi.
 */
export const metadata: Metadata = {
  title: 'Chọn cơ sở y tế — MRQC | Viet HIS',
};

export default async function OrgChoosePage() {
  const operator = await requireOperator();
  const orgResult = await getOrgList(operator).then(
    (orgs) => ({ orgs, loadError: false }),
    () => ({ orgs: [] as Awaited<ReturnType<typeof getOrgList>>, loadError: true }),
  );
  const orgs = orgResult.orgs;
  const org = orgs.find((o) => o.organizeId === operator.topOrganizeId || o.topOrganizeId === operator.topOrganizeId);
  // vòng 15 S2: tên cơ sở/tài khoản '' hoặc chỉ khoảng trắng (đệm
  // char) trước đây hiện ô trống thay vì fallback '— (…)'; trim
  // trước, rỗng coi như chưa xác định được.
  const orgName = org?.name?.trim() ? org.name.trim() : undefined;
  const accountCode = operator.userCode?.trim() ? operator.userCode.trim() : undefined;
  const note = orgResult.loadError
    ? 'Không tải được danh sách cơ sở từ hệ thống gốc nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở. Tải lại trang để thử lại.'
    : orgs.length === 0
      ? 'Hệ thống gốc không trả cơ sở nào cho tài khoản này nên chưa xác định được tên cơ sở hiện tại; điều này không có nghĩa là chỉ có một cơ sở.'
      : !org
        ? `Hệ thống gốc trả ${orgs.length} cơ sở nhưng không cơ sở nào khớp phiên đăng nhập hiện tại nên trang này không khẳng định cơ sở nào là cơ sở hiện tại.`
        : orgs.length === 1
          ? 'Tên cơ sở tra từ hệ thống gốc. Hệ thống chỉ trả một cơ sở cho tài khoản này nên không có lựa chọn khác để chuyển đổi.'
          : `Tên cơ sở tra từ hệ thống gốc. Hệ thống trả ${orgs.length} cơ sở cho tài khoản này; trang này chưa hỗ trợ chuyển sang cơ sở khác.`;
  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <h1 className="text-2xl font-bold text-slate-900">Chọn cơ sở y tế</h1>
      <p className="mt-1 text-sm text-slate-600">
        Cơ sở y tế hiện tại của tài khoản{org && orgs.length === 1 ? ' (hệ thống chỉ trả một cơ sở cho tài khoản này)' : ''}.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-white p-4" data-testid="current-org">
        <dl className="text-sm">
          <div className="flex flex-wrap gap-1">
            <dt className="font-semibold">Tên cơ sở:</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{orgName ?? '— (chưa xác định được từ dữ liệu trả về)'}</dd>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            <dt className="font-semibold">Tài khoản:</dt>
            <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{accountCode ?? '—'}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-slate-600" role={orgResult.loadError ? 'alert' : undefined}>
          {note}
        </p>
      </div>
    </Shell>
  );
}
