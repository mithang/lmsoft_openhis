'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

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
 */
export function OrgSwitchList({ orgs }: { orgs: SwitchableOrg[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);
  const busyRef = useRef(false);

  async function switchOrg(org: SwitchableOrg) {
    if (busyRef.current || org.isCurrent) return;
    busyRef.current = true;
    setBusyId(org.organizeId);
    setError(null);
    setDoneName(null);
    try {
      const res = await fetch('/api/auth/switch-org', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dstnOrgId: org.organizeId }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        data?: { organizeId?: string };
      } | null;
      if (!res.ok || json?.ok !== true || (json.data?.organizeId ?? '').toLowerCase() !== org.organizeId.toLowerCase()) {
        throw new Error(json?.error?.trim() ? json.error : 'Không chuyển được cơ sở y tế');
      }
      setDoneName(org.name);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không chuyển được cơ sở y tế');
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  return (
    <div className="mt-4">
      <ul className="divide-y divide-slate-200 rounded-md border border-slate-300 bg-white" data-testid="org-switch-list">
        {orgs.map((org) => (
          <li
            key={org.organizeId}
            className="flex min-h-[44px] flex-wrap items-center justify-between gap-2 px-4 py-3"
          >
            <span className="min-w-0">
              <span className="block break-words text-sm font-semibold text-slate-900">{org.name}</span>
              {org.code ? <span className="block text-sm text-slate-600">Mã cơ sở: {org.code}</span> : null}
            </span>
            {org.isCurrent ? (
              <span className="rounded-md border border-[#003087] px-3 py-2 text-sm font-semibold text-[#003087]">
                Cơ sở hiện tại
              </span>
            ) : (
              <button
                type="button"
                aria-disabled={busyId !== null || undefined}
                aria-busy={busyId === org.organizeId || undefined}
                className={`min-h-[44px] rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] ${
                  busyId !== null ? 'cursor-not-allowed opacity-50' : 'hover:bg-[#00205c]'
                }`}
                onClick={() => void switchOrg(org)}
              >
                {busyId === org.organizeId ? 'Đang chuyển…' : 'Chuyển đến cơ sở này'}
              </button>
            )}
          </li>
        ))}
      </ul>
      {doneName ? (
        <p role="status" className="mt-3 border-l-4 border-l-[#003087] bg-white px-4 py-2 text-sm font-medium text-slate-800">
          Đã chuyển sang cơ sở: {doneName}. Dữ liệu các trang từ nay theo cơ sở này.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 border-l-4 border-l-red-700 bg-white px-4 py-2 text-sm font-medium text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}
