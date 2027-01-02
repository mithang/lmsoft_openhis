import type { Metadata } from 'next';
import { ContentLink } from '@/components/ContentLink';
import { AppAlert, AppCard } from '@his-next/ui-web';
import { friendlyErrorMessage } from '@his-next/i18n';
import { getOrgList } from '@/lib/baseapi';
import { currentOrgOf } from '@/lib/current-org';
import { ownProfileOf } from '@/lib/personal-info';
import { normalizedUserOrganizeId } from '@/lib/user-token';
import { requireOperator } from '@/lib/require-operator';
import { callSsoAdmin } from '@/lib/sso-admin';
import { parseHeldRoles, type HeldRole } from '@/lib/user-roles';
import { fetchSysUserPage, type SysUserRow } from '@/lib/users';
import { Shell } from '@/components/Shell';

export const dynamic = 'force-dynamic';

/**
 * Thông tin cá nhân của chính tài khoản đăng nhập — mục 30
 * SysUser/PersonalInfo (vòng 18 S6).
 *
 * Gốc MRQC: liên kết "Thông tin cá nhân" ở header trỏ
 * /SystemManage/SysUser/PersonalInfo nhưng action chỉ trả trang
 * thông báo SysManageNotice (MRQC không có view SysUser của nhà
 * cung cấp, D-NX28-AUDIT-003) và không có form đổi mật khẩu
 * (RevisePassword chỉ có ở HOSP/PDS). Trang này xây phần thật còn
 * thiếu: danh tính lấy từ phiên máy chủ (không nhận tài khoản từ
 * địa chỉ hay tham số truy vấn), hồ sơ tra qua GetSysUserPage và
 * chỉ hiện khi khớp cả tài khoản lẫn mã người dùng của phiên
 * (ownProfileOf), vai trò đang giữ đọc thật qua GetRoleList.
 * Chỉ đọc — sửa hồ sơ, gán/đổi vai trò, đổi mật khẩu không mở tại
 * đây (gán/đổi vai trò mục 31/35 mở ở chi tiết người dùng).
 */
export const metadata: Metadata = {
  title: 'Thông tin cá nhân — MRQC | Viet HIS',
};

function text(v: string | null | undefined): string {
  // MRQC r73 S2 (residual vòng 71): gạch trần "-"/" — " cũng là
  // trống như rỗng — trước đây Field chỉ chặn "—" nên gạch ngắn
  // hiện nguyên ở ô hồ sơ/phiên thay fallback sr-only có dấu.
  const t = (v ?? '').trim();
  return t === '' || t === '—' || t === '-' ? '—' : t;
}

function nameLabel(v: string | null | undefined, fallback: string): string {
  const t = (v ?? '').trim();
  return t === '' || t === '—' || t === '-' ? fallback : t;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:gap-4">
      <dt className="w-48 max-w-full shrink-0 text-sm font-medium text-slate-600">{label}</dt>
      <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-900">
        {/* vòng 26 S2: "—" trần bị trình đọc đọc thành dấu gạch;
            mắt thấy gạch, trình đọc nghe rõ là trống như Field
            chi tiết người dùng (vòng 23 S3) và ManageBrowse. */}
        {value === '—' ? (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Không có dữ liệu</span>
          </>
        ) : value}
      </dd>
    </div>
  );
}

export default async function PersonalInfoPage() {
  const operator = await requireOperator();
  const account = (operator.userCode ?? '').trim();
  const userId = (operator.userId ?? '').trim();

  // Hồ sơ của chính tài khoản: quét theo từ khóa tài khoản của phiên
  // (tìm chứa ở hệ thống gốc) tới khi khớp cả tài khoản lẫn mã người
  // dùng, trần quét 1000 dòng như chi tiết người dùng.
  let profile: SysUserRow | undefined;
  let profileError: string | null = null;
  if (!account || !userId) {
    profileError = 'Phiên đăng nhập thiếu tài khoản hoặc mã người dùng nên chưa tra được hồ sơ.';
  } else {
    try {
      let scanned = 0;
      while (!profile && scanned < 1000) {
        const page = await fetchSysUserPage(operator, {
          offset: scanned,
          limit: 100,
          sort: 'account',
          order: 'asc',
          keyword: account,
        });
        profile = ownProfileOf(page.rows, account, userId);
        scanned += page.rows.length;
        if (page.rows.length === 0 || scanned >= page.total) break;
      }
      if (!profile) {
        profileError = 'Không tìm thấy hồ sơ khớp với tài khoản đang đăng nhập trong cơ sở hiện tại.';
      }
    } catch (e) {
      profileError = friendlyErrorMessage(e, 'Không tải được hồ sơ từ hệ thống gốc');
    }
  }

  const [rolesRes, orgsRes] = await Promise.allSettled([
    userId
      ? callSsoAdmin(operator, 'GetRoleList', { targetUserId: userId }).then((raw) => {
          const roles = parseHeldRoles(raw);
          if (!roles) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
          return roles;
        })
      : Promise.reject(new Error('Phiên đăng nhập thiếu mã người dùng')),
    getOrgList(operator),
  ]);
  const roles: HeldRole[] | null = rolesRes.status === 'fulfilled' ? rolesRes.value : null;
  const rolesError =
    rolesRes.status === 'rejected'
      ? friendlyErrorMessage(rolesRes.reason, 'Không tải được vai trò')
      : null;

  // Tên cơ sở thật khớp mã tổ chức của phiên (như /api/menu), không
  // lấy cơ sở đầu danh sách khi không khớp.
  // Vòng 19 S4: org phiên chuẩn hóa top -> organize như JWT
  // user (top trắng không chặn organizeId thật) và khớp
  // organizeId trước topOrganizeId (lib/current-org) để không
  // hiện tên cơ sở con ZZFAKE137 như cơ sở hiện tại.
  const orgId = normalizedUserOrganizeId(operator);
  const matchedOrg =
    orgsRes.status === 'fulfilled' ? currentOrgOf(orgsRes.value, orgId) : undefined;
  // MRQC r73 S2: tên cơ sở/khoa gạch trần không chặn tên/mã thật
  // phía sau; mã gạch trần không dính "( - )".
  const orgName = nameLabel(matchedOrg?.name, '') || nameLabel(profile?.organizeName, '');

  const departmentName = nameLabel(profile?.departmentName, '');
  const departmentCode =
    nameLabel(profile?.departmentCode, '') || nameLabel(operator.departmentCode, '');
  const department = departmentName
    ? departmentCode
      ? `${departmentName} (${departmentCode})`
      : departmentName
    : text(departmentCode);
  const languageCode = nameLabel(profile?.languageType, '');
  const zt = nameLabel(profile?.zt != null ? String(profile.zt) : '', '');
  const adminFlags = [
    operator.isRoot ? 'Quản trị gốc' : '',
    operator.isAdministrator ? 'Quản trị hệ thống' : '',
    operator.isHospAdministrator ? 'Quản trị bệnh viện' : '',
  ].filter(Boolean);

  return (
    <Shell userCode={operator.userCode ?? operator.userName ?? ''}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Thông tin cá nhân</h1>
        <p className="mt-1 break-words text-sm text-slate-600">
          Hồ sơ của chính tài khoản đang đăng nhập — dữ liệu thật từ hệ thống gốc, trong phạm vi cơ
          sở hiện tại của phiên.
        </p>
      </header>

      <p
        className="mb-6 rounded-md border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-3 py-2 text-sm text-slate-800"
        data-testid="personal-info-readonly-note"
      >
        Chỉ đọc — trang này không sửa hồ sơ, không gán/đổi vai trò và không đổi mật khẩu. MRQC gốc
        không có form đổi mật khẩu tại PersonalInfo; gán/đổi vai trò thực hiện ở chi tiết người dùng.
      </p>

      {profileError ? (
        <div className="mb-6" data-testid="personal-info-profile-error">
          <AppAlert tone="danger" title="Chưa tải được hồ sơ của tài khoản">
            {/* MRQC r46 S2: AppAlert dùng chung không có lớp bẻ
                chuỗi — thông điệp lỗi máy chủ chuỗi liền dài tràn
                ngang mobile nếu đặt trần (mẫu LoginForm). */}
            <span className="block min-w-0 max-w-full break-words [overflow-wrap:anywhere]">
              {profileError} Thông tin phiên ở dưới vẫn là danh tính thật của lần đăng nhập này; tải
              lại trang để thử lại.
            </span>
          </AppAlert>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AppCard title="Hồ sơ tài khoản" subtitle="Nguồn: danh sách người dùng của hệ thống gốc">
          <dl data-testid="personal-info-profile">
            {/* MRQC r73 S2: hồ sơ gạch trần không chặn danh tính
                phiên thật phía sau. */}
            <Field label="Tài khoản đăng nhập" value={text(nameLabel(profile?.account, '') || account)} />
            <Field label="Tên nhân viên" value={text(nameLabel(profile?.name, '') || nameLabel(operator.userName, ''))} />
            <Field label="Mã nhân viên" value={text(nameLabel(profile?.gh, '') || nameLabel(operator.rygh, ''))} />
            <Field label="Khoa / Phòng" value={department} />
            <Field label="Cơ sở y tế" value={text(orgName)} />
            <Field
              label="Ngôn ngữ"
              value={languageCode.toLowerCase() === 'en' ? 'Tiếng Anh' : text(languageCode)}
            />
            <Field
              label="Trạng thái khóa"
              value={
                profile?.locked === true
                  ? 'Đã khóa'
                  : profile?.locked === false
                    ? 'Không khóa'
                    : 'Không rõ'
              }
            />
            <Field
              label="Trạng thái tài khoản"
              value={zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng' : zt ? `Mã trạng thái ${zt}` : '—'}
            />
          </dl>
        </AppCard>

        <div className="flex flex-col gap-4">
          <AppCard title="Vai trò đang giữ" subtitle="Nguồn: cây vai trò của tổ chức hiện tại">
            <div data-testid="personal-info-roles">
              {rolesError ? (
                <p role="alert" className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-sm text-slate-800">
                  Chưa tải được vai trò: {rolesError}
                </p>
              ) : roles && roles.length === 0 ? (
                <p className="text-sm text-slate-700">
                  Tài khoản này chưa được gán vai trò nào trong tổ chức hiện tại.
                </p>
              ) : (
                <ul className="flex min-w-0 max-w-full flex-wrap gap-2">
                  {(roles ?? []).map((r) => (
                    <li
                      key={r.id}
                      className="max-w-full break-words [overflow-wrap:anywhere] rounded-md border border-[#D0D7DE] bg-[#F0F4F5] px-3 py-1 text-sm font-medium text-[#003087]"
                    >
                      {nameLabel(r.name, '(không rõ tên vai trò)')}
                      {nameLabel(r.code, '') ? <span className="ml-1 font-normal">({nameLabel(r.code, '')})</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </AppCard>

          <AppCard title="Phiên đăng nhập hiện tại" subtitle="Danh tính máy chủ ghi nhận cho lần đăng nhập này">
            <dl data-testid="personal-info-session">
              <Field label="Tài khoản" value={text(account)} />
              <Field label="Họ tên trong phiên" value={text(operator.userName?.trim())} />
              <Field label="Mã khoa trong phiên" value={text(operator.departmentCode?.trim())} />
              {adminFlags.length > 0 ? (
                <Field label="Quyền quản trị" value={adminFlags.join(', ')} />
              ) : null}
              {nameLabel(operator.loginIPAddress, '') ? (
                <Field label="Địa chỉ đăng nhập" value={nameLabel(operator.loginIPAddress, '')} />
              ) : null}
            </dl>
            <p className="mt-4 flex flex-wrap gap-2">
              <ContentLink
                href="/chon-co-so"
                className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              >
                Cơ sở y tế của phiên
              </ContentLink>
              <ContentLink
                href="/thong-bao-chua-doc"
                className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center justify-center break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
              >
                Thông báo chưa đọc
              </ContentLink>
            </p>
          </AppCard>
        </div>
      </div>
    </Shell>
  );
}
