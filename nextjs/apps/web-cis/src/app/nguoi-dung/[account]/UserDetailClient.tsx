'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { lockText, userCellText, ztLabel, type UserRow } from '../UsersClient';
import type { HeldRole } from '@/lib/user-roles';
import { errorText } from '@/lib/text-normalize';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:gap-4">
      <dt className="w-48 shrink-0 text-sm font-medium text-slate-600">{label}</dt>
      <dd className="min-w-0 break-all text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function text(v: unknown): string {
  // dot-1578: như danh sách — trắng hiện '—', đệm trim.
  // dot-1900: dùng chung userCellText như danh sách (boolean sai
  // kiểu -> '—', mảng tên khoa vẫn nối dot-1756); locked boolean
  // thật vẫn qua lockText riêng, không qua text().
  return userCellText(v);
}

/**
 * Chi tiết người dùng chỉ-đọc (dot-114 #126 — copy mẫu dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Vai trò đọc thật qua GetRoleList (dot-2027);
 * Session vẫn ghi rõ chưa có dữ liệu — KHÔNG bịa session.
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roles, setRoles] = useState<HeldRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);
  // dot-1958: lỗi tải hồ sơ từng không có đường thử lại tại chỗ như
  // danh sách người dùng (onRetry dot-1951/UsersClient); nonce tăng
  // để effect chạy lại, guard cancelled cũ vẫn chống response muộn.
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setRow(null);
    setLoadError(null);
    fetch(`/api/nguoi-dung/${encodeURIComponent(account.trim())}`, { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as DetailResponse | null;
        // dot-1662: data vô hướng/mảng từng setRow rồi hiện hồ sơ
        // toàn '—' như tìm thấy người dùng.
        if (
          !r.ok ||
          body?.ok !== true ||
          !body.data ||
          typeof body.data !== 'object' ||
          Array.isArray(body.data)
        ) {
          throw new Error(
            errorText(
              r.status === 401
                ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
                : r.status === 404
                  ? `Không tìm thấy người dùng có tài khoản “${account.trim()}”.`
                  : `Không tải được dữ liệu (HTTP ${r.status})`,
              body?.error,
            ),
          );
        }
        if (!cancelled) setRow(body.data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [account, reloadNonce]);

  // dot-2027: vai trò đang giữ đọc thật (SsoAdmin GetRoleList gốc,
  // checkstate>0) qua BFF /api/sso-admin — chỉ đọc, không gán/bỏ tại đây.
  useEffect(() => {
    if (!row) return;
    const userId = (row.id ?? '').trim();
    if (!userId) {
      setRolesError('Hồ sơ không có mã người dùng nên chưa tra được vai trò.');
      return;
    }
    let cancelled = false;
    setRoles(null);
    setRolesError(null);
    fetch('/api/sso-admin', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ action: 'GetRoleList', targetUserId: userId }),
    })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; error?: string } | null;
        // dot-2108: như web-or dot-2107 — error ''/trắng/object chặn fallback HTTP.
        // dot-2135: guard chặt như nhánh hồ sơ trên — ok:'false'/1
        // (truthy) không được qua như thành công; BFF trả ok boolean.
        if (!r.ok || body?.ok !== true) throw new Error(errorText(`Không tải được vai trò (HTTP ${r.status})`, body?.error));
        // BFF đã lọc checkstate>0 thành HeldRole[] (parseHeldRoles phía
        // server); client chỉ nhận dòng đúng shape, không bịa vai trò.
        const data = Array.isArray(body.data)
          ? body.data.filter(
              (x): x is HeldRole =>
                !!x && typeof x === 'object' &&
                typeof (x as HeldRole).id === 'string' && !!(x as HeldRole).id.trim() &&
                typeof (x as HeldRole).name === 'string' && !!(x as HeldRole).name.trim(),
            )
          : [];
        if (!cancelled) setRoles(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setRolesError(friendlyErrorMessage(e, 'Không tải được vai trò'));
      });
    return () => {
      cancelled = true;
    };
  }, [row]);

  if (loadError) {
    return (
      <div data-testid="nguoi-dung-detail-error">
        <ErrorState
          title="Không tải được hồ sơ người dùng"
          description={loadError}
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
        <p className="mt-4">
          <Link prefetch={false} href="/nguoi-dung" className="text-sm font-medium text-teal-800 underline hover:text-teal-900">
            ← Quay lại danh sách người dùng
          </Link>
        </p>
      </div>
    );
  }
  if (row === null) {
    return (
      <div data-testid="nguoi-dung-detail-loading">
        <LoadingState label="Đang tải hồ sơ người dùng…" />
      </div>
    );
  }

  return (
    <div data-testid="nguoi-dung-detail">
      <dl className="rounded-md border border-slate-200 bg-white px-4 py-2">
        <Field label="Tài khoản" value={text(row.account)} />
        <Field label="Tên nhân viên" value={text(row.name)} />
        <Field label="Mã nhân viên" value={text(row.gh)} />
        <Field
          label="Khoa"
          value={text(row.departmentName) !== '—' ? `${text(row.departmentName)} (${text(row.departmentCode)})` : text(row.departmentCode)}
        />
        <Field label="Mã tổ chức" value={text(row.organizeId)} />
        <Field
          label="Tên tổ chức"
          value={text(row.organizeName) !== '—' ? text(row.organizeName) : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Mã người dùng" value={text(row.id)} />
        <Field label="Tổ chức cấp trên" value={text(row.topOrganizeId)} />
        <Field label="Ngôn ngữ" value={text(row.languageType)} />
        <Field
          label="Trạng thái khóa"
          value={`${lockText(row.locked)}${ztLabel(row.zt) ? ` (${ztLabel(row.zt)})` : ''}`}
        />
      </dl>

      <section className="mt-6" aria-labelledby="roles-heading">
        <h2 id="roles-heading" className="text-lg font-semibold text-slate-900">
          Vai trò đang giữ
        </h2>
        <div className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-roles">
          {rolesError ? (
            <span>Chưa tải được vai trò: {rolesError}</span>
          ) : roles === null ? (
            <span>Đang tải vai trò…</span>
          ) : roles.length === 0 ? (
            <span>Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.</span>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 font-medium text-teal-900">
                  {r.name}
                  {r.code ? <span className="ml-1 font-normal text-teal-700">({r.code})</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="text-lg font-semibold text-slate-900">
          Phiên đang mở
        </h2>
        <p className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-sessions">
          Không có điểm cuối nào trả thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="mt-6 text-sm text-slate-600">
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p className="mt-4">
        <Link prefetch={false}
          href="/nguoi-dung"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100"
        >
          ← Quay lại danh sách người dùng
        </Link>
      </p>
    </div>
  );
}
