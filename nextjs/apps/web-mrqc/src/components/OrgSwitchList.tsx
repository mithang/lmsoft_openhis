'use client';

import { useEffect, useRef, useState } from 'react';

export interface SwitchableOrg {
  organizeId: string;
  name: string;
  code: string | null;
  isCurrent: boolean;
}

/**
 * Vòng 18 S3 (mục 44/45): danh sách cơ sở tài khoản được
 * chuyển tới (backend trả theo liên kết nhân viên) + nút
 * chuyển thật qua POST /api/auth/switch-org. Chỉ báo thành
 * công khi máy chủ xác nhận ok và trả đúng cơ sở đích; lỗi
 * hiện nguyên thông điệp máy chủ, cơ sở hiện tại không đổi.
 * Chặn bấm đúp; aria-disabled thay disabled để focus không
 * rơi về body (mẫu LogoutButton vòng 13).
 *
 * Vòng 19 S4: chuyển thành công tải lại toàn trang như gốc
 * SwithOrg thay vì chỉ router.refresh — Shell nạp menu/tên cơ
 * sở một lần khi mount nên refresh giữ trạng thái client cũ,
 * dòng "Tổ chức hiện tại" trên cùng trang vẫn là cơ sở cũ mâu
 * thuẫn danh sách. Thông báo thành công giữ qua sessionStorage
 * để hiện sau khi tải lại, đọc một lần rồi xóa.
 *
 * Vòng 20 S3 (a11y): tên truy cập nút kèm cơ sở đích —
 * trước đây mọi cơ sở đều "Chuyển đến cơ sở này" giống hệt,
 * trình đọc màn hình liệt kê nút không phân biệt được đích
 * (chuyển nhầm cơ sở là làm việc trên dữ liệu cơ sở khác);
 * aria-label chứa nguyên văn nhãn nhìn thấy + tên/mã cơ sở,
 * trạng thái bận cũng vậy. Danh sách có h2 để điều hướng
 * theo tiêu đề tới được.
 *
 * Vòng 37 S3 (a11y): vùng sống thành công/lỗi luôn mounted
 * (trống sr-only) — trước đây chỉ mount khi đã có chữ nên
 * trình đọc màn hình không thông báo tin cậy, nhất là thông
 * báo thành công nạp từ sessionStorage sau tải lại trang.
 * Tên cơ sở rỗng/toàn khoảng trắng dùng cùng nhãn thay thế
 * "Chưa có tên cơ sở" như chữ nhìn thấy (r35 S2) trong
 * aria-label và thông báo thành công, thay tên thô kết thúc
 * bằng ": " trơ không phân biệt được đích chuyển.
 *
 * Vòng 56 S3 (a11y): vùng status luôn mounted thông báo cả
 * tiến trình đang chuyển tới cơ sở đích (trước đây trống
 * suốt lúc bận — đổi tên nút đang giữ focus + aria-busy
 * không được thông báo tin cậy); thành công giữ trạng thái
 * bận tới khi trang tải lại thay vì finally gỡ bận ngay sau
 * reload() làm nút lật chữ/tên và bấm đúp được; tên gạch
 * trần "—"/"-" lùi về nhãn thay thế như tên rỗng, tên có
 * chữ cắt khoảng trắng đệm.
 */
const SWITCHED_ORG_KEY = 'mrqc-org-switched-name';

function orgDisplayName(org: SwitchableOrg): string {
  // MRQC r56 S3: gạch trần là placeholder chưa có tên, không
  // phải tên — đọc lên không phân biệt được cơ sở đích.
  const name = org.name.trim();
  return name && name !== '—' && name !== '-' ? name : 'Chưa có tên cơ sở';
}

// MRQC r64 S2: mã cơ sở gạch trần là placeholder chưa có mã như
// tên gạch trần ở trên — bỏ hẳn dòng/hậu tố mã thay vì hiện
// "Mã cơ sở: —" và đọc "mã cơ sở —" trong aria-label.
function orgDisplayCode(org: SwitchableOrg): string {
  const code = org.code?.trim() ?? '';
  return code === '—' || code === '-' ? '' : code;
}

// MRQC r75 S2: thông điệp máy chủ/tên cơ sở cũ gạch trần là
// placeholder như rỗng — lùi fallback/bỏ thông báo thay alert
// hay "Đã chuyển sang cơ sở: -." (họ nameLabel vòng 74); chữ
// thật giữ nguyên đã trim, sai kiểu thành fallback.
function nameLabel(v: unknown, fallback: string): string {
  const text = typeof v === 'string' ? v.trim() : '';
  return text === '' || text === '—' || text === '-' ? fallback : text;
}

export function OrgSwitchList({ orgs }: { orgs: SwitchableOrg[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    try {
      const name = window.sessionStorage.getItem(SWITCHED_ORG_KEY);
      // MRQC r49 S2: tên toàn khoảng trắng (dữ liệu cũ/hỏng)
      // không hiện thông báo cụt đuôi "Đã chuyển sang cơ sở:  .".
      if (name !== null) window.sessionStorage.removeItem(SWITCHED_ORG_KEY);
      const done = nameLabel(name, '');
      if (done) setDoneName(done);
    } catch {
      // sessionStorage bị chặn: trang đã tải lại đúng cơ sở mới,
      // chỉ mất dòng thông báo, không chặn thao tác.
    }
  }, []);

  async function switchOrg(org: SwitchableOrg) {
    if (busyRef.current || org.isCurrent) return;
    busyRef.current = true;
    setBusyId(org.organizeId);
    setError(null);
    setDoneName(null);
    // MRQC r81 S2: mã cơ sở đệm khoảng trắng (cột char) trim
    // một lần cho cả gửi và so khớp đích — trước đây gửi nguyên
    // văn và so khớp chỉ hạ chữ thường, máy chủ trả mã đã trim
    // thì chuyển thành công thật vẫn báo không chuyển được.
    // Mã rỗng/toàn khoảng trắng không khớp thành công giả.
    const dstnOrgId = org.organizeId.trim();
    try {
      const res = await fetch('/api/auth/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dstnOrgId }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        data?: { organizeId?: string };
      } | null;
      if (!res.ok || json?.ok !== true || dstnOrgId === '' || (json.data?.organizeId ?? '').trim().toLowerCase() !== dstnOrgId.toLowerCase()) {
        throw new Error(nameLabel(json?.error, 'Không chuyển được cơ sở y tế'));
      }
      try {
        window.sessionStorage.setItem(SWITCHED_ORG_KEY, orgDisplayName(org));
      } catch {
        // như trên: không giữ được thông báo vẫn tải lại trang.
      }
      // MRQC r56 S3: thành công giữ nguyên trạng thái bận tới
      // khi trang tải lại — gỡ bận ở đây làm nút đang giữ focus
      // lật chữ/tên truy cập và bấm đúp được trong lúc chờ
      // reload. Chỉ nhánh lỗi mới gỡ bận để thử lại; nút vẫn
      // mounted (aria-disabled, không disabled) nên focus
      // không rơi về body khi thử lại.
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không chuyển được cơ sở y tế');
      busyRef.current = false;
      setBusyId(null);
    }
  }

  const busyOrg = orgs.find((o) => o.organizeId === busyId) ?? null;

  return (
    <div className="mt-4 min-w-0 max-w-full">
      <h2 className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] text-base font-semibold text-slate-900">Cơ sở tài khoản được chuyển tới</h2>
      {/* MRQC r35 S2: danh sách rỗng hiện chữ rõ, không khung trống. */}
      {orgs.length === 0 ? (
        <p role="status" className="mt-2 min-w-0 break-words [overflow-wrap:anywhere] rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
          Chưa có cơ sở nào tài khoản được chuyển tới.
        </p>
      ) : null}
      {/* MRQC r40 S2: không cơ sở nào thì không render khung
          danh sách trống dưới câu rỗng ở trên. */}
      {orgs.length > 0 ? (
      <ul className="mt-2 min-w-0 max-w-full divide-y divide-slate-200 rounded-md border border-slate-300 bg-white" data-testid="org-switch-list">
        {orgs.map((org) => (
          <li
            key={org.organizeId}
            className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-4 py-3"
          >
            <span className="min-w-0">
              {/* MRQC r64 S2: một dòng tên duy nhất qua
                  orgDisplayName như aria-label — trước đây tên
                  nhìn thấy nguyên văn đệm, tên gạch trần hiện
                  "—" lệch tên truy cập "Chưa có tên cơ sở"
                  (r35/r49 hai nhánh, r56 S3 mới sửa phía aria). */}
              <span className="block break-words [overflow-wrap:anywhere] text-sm font-semibold text-slate-900">{orgDisplayName(org)}</span>
              {orgDisplayCode(org) ? (
                <span className="block break-words [overflow-wrap:anywhere] text-sm text-slate-600">Mã cơ sở: {orgDisplayCode(org)}</span>
              ) : null}
            </span>
            {org.isCurrent ? (
              <span className="inline-flex min-h-[44px] min-w-[44px] max-w-full items-center break-words [overflow-wrap:anywhere] rounded-md border border-[#003087] px-3 py-2 text-sm font-semibold text-[#003087]">
                Cơ sở hiện tại
              </span>
            ) : (
              <button
                type="button"
                aria-label={
                  busyId === org.organizeId
                    ? `Đang chuyển… tới cơ sở ${orgDisplayName(org)}${orgDisplayCode(org) ? `, mã cơ sở ${orgDisplayCode(org)}` : ''}`
                    : `Chuyển đến cơ sở này: ${orgDisplayName(org)}${orgDisplayCode(org) ? `, mã cơ sở ${orgDisplayCode(org)}` : ''}`
                }
                aria-disabled={busyId !== null || undefined}
                aria-describedby={busyId !== null ? 'mrqc-org-switch-status' : undefined}
                aria-busy={busyId === org.organizeId || undefined}
                className={`min-h-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
                  busyId !== null ? 'cursor-not-allowed opacity-50' : 'hover:bg-[#00205c]'
                } min-w-[44px]`}
                onClick={() => void switchOrg(org)}
              >
                {busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}
              </button>
            )}
          </li>
        ))}
      </ul>
      ) : null}
      {/* MRQC r37 S3: vùng sống luôn mounted, trống sr-only —
          chữ đổi trong vùng đã hiện diện mới được thông báo.
          MRQC r56 S3: lúc đang chuyển vùng này thông báo tiến
          trình kèm cơ sở đích (sr-only vì nút đã hiện "Đang
          chuyển…"); không aria-busy trên vùng sống để không
          hoãn thông báo. Lỗi đi qua role="alert" ở dưới.
          MRQC r70 S3: vùng này có id làm đích
          aria-describedby lý do khóa cho mọi nút chuyển khi
          một cơ sở đang chuyển — trước đây các nút còn lại
          cùng aria-disabled mà không nghe được đang khóa vì
          đang chuyển tới cơ sở đích nào. */}
      <p role="status" className={doneName ? 'mt-3 border-l-4 border-l-[#003087] min-w-0 break-words [overflow-wrap:anywhere] bg-white px-4 py-2 text-sm font-medium text-slate-800' : 'sr-only'} id="mrqc-org-switch-status">
        {doneName
          ? `Đã chuyển sang cơ sở: ${doneName}. Dữ liệu các trang từ nay theo cơ sở này.`
          : busyOrg
            ? `Đang chuyển tới cơ sở ${orgDisplayName(busyOrg)}${orgDisplayCode(busyOrg) ? `, mã cơ sở ${orgDisplayCode(busyOrg)}` : ''}…`
            : ''}
      </p>
      <p role="alert" className={error ? 'mt-3 border-l-4 border-l-red-700 min-w-0 break-words [overflow-wrap:anywhere] bg-white px-4 py-2 text-sm font-medium text-red-800' : 'sr-only'}>
        {error ?? ''}
      </p>
    </div>
  );
}
