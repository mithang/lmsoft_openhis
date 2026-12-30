'use client';
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText } from '@/lib/identity-text';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { lockText, ztText, type UserRow } from '../UsersClient';
import { parseHeldRoles, type HeldRole } from '@/lib/user-roles';
import { languageTypeLabel } from '@/lib/code-labels';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  // Vòng 29 S2 premium ocean: mỗi trường thành thẻ nhỏ trắng vạch
  // trái xanh biển trong panel tint, nhãn kèm điểm nhấn trang trí.
  return (
    <div className="flex min-h-[44px] min-w-0 flex-col justify-center gap-0.5 rounded-xl border border-[var(--his-ocean-border)] border-l-4 border-l-[var(--his-ocean-primary)] bg-white px-4 py-3 shadow-[var(--his-shadow-sm)]">
      <dt className="flex items-center gap-2 text-sm font-bold text-[var(--his-ocean-header)]">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
        {label}
      </dt>
      <dd className="min-w-0 break-words pl-4 text-sm font-semibold leading-6 tabular-nums text-[var(--his-ocean-text)] [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

function text(v: unknown): string {
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim như cũ.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/**
 * Chi tiết người dùng chỉ-đọc (dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Vai trò đọc thật qua Role_GetRoleList (dot-2025);
 * Session vẫn ghi rõ chưa có dữ liệu — KHÔNG bịa session. dot-1410: không hiện GUID
 * organizeId/id/topOrganizeId thô (chỉ tên tổ chức).
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roles, setRoles] = useState<HeldRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);
  // Vòng 24 S3: thử lại tại chỗ khi lỗi tải hồ sơ (cùng endpoint
  // đọc); nút Thử lại tự gỡ khi tải lại nên ghi ý định tiêu điểm
  // chờ — thành công về thẻ định danh, lỗi lại về vùng lỗi, tải
  // đầu không cướp tiêu điểm.
  const [reloadSeq, setReloadSeq] = useState(0);
  const retryFocusRef = useRef(false);
  const identityRef = useRef<HTMLElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRow(null);
    setLoadError(null);
    fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`, { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as DetailResponse | null;
        // dot-2136: guard chặt như web-emr dot-2135 — ok:'false'/1
        // (truthy) không qua; data vô hướng/mảng không setRow hồ sơ toàn '—'.
        if (
          !r.ok ||
          body?.ok !== true ||
          !body.data ||
          typeof body.data !== 'object' ||
          Array.isArray(body.data)
        ) {
          throw new Error(
            errorText(
              body?.error,
              r.status === 401
                ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
                : r.status === 404
                  ? `Không tìm thấy người dùng có tài khoản “${account}”.`
                  : `Không tải được dữ liệu (HTTP ${r.status})`),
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
  }, [account, reloadSeq]);

  // Vòng 24 S3: áp ý định tiêu điểm chờ sau thử lại hồ sơ.
  useEffect(() => {
    if (!retryFocusRef.current) return;
    if (loadError) {
      retryFocusRef.current = false;
      errorRef.current?.focus();
    } else if (row !== null) {
      retryFocusRef.current = false;
      identityRef.current?.focus();
    }
  }, [row, loadError]);

  // dot-2025: vai trò đang giữ đọc thật (RoleController.GetRoleList gốc,
  // checkstate>0) qua BFF /api/base — chỉ đọc, không gán/bỏ tại đây.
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
    fetch(`/api/base?action=Role_GetRoleList&userId=${encodeURIComponent(userId)}`, {
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; count?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) throw new Error(errorText(body?.error, `Không tải được vai trò (HTTP ${r.status})`));
        // dot-2159: data/count lệch shape → lỗi tường minh qua
        // parseHeldRoles fail-closed, không [] giả; [] thật giữ nguyên.
        const heldRoles = parseHeldRoles(body.data, body.count);
        if (!heldRoles) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
        if (!cancelled) setRoles(heldRoles);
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
      <div ref={errorRef} tabIndex={-1} aria-label="Lỗi tải hồ sơ người dùng" data-testid="nguoi-dung-detail-error" className="min-w-0 max-w-full rounded-2xl focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <ErrorState title="Không tải được hồ sơ người dùng" description={loadError} onRetry={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} />
        <p className="mt-4">
          <Link prefetch={false} href="/quan-tri/nguoi-dung" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2">
            <span aria-hidden="true">← </span>Quay lại danh sách người dùng
          </Link>
        </p>
      </div>
    );
  }
  if (row === null) {
    return (
      <div data-testid="nguoi-dung-detail-loading" className="min-w-0 max-w-full rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 shadow-[var(--his-shadow-sm)]">
        <LoadingState label="Đang tải hồ sơ người dùng…" />
      </div>
    );
  }

  return (
    <div data-testid="nguoi-dung-detail" className="min-w-0 max-w-full space-y-6">
      {/* dot-3363 slice 2/6 vòng 4: hồ sơ premium ocean, chỉ trình bày.
          dot-3370 vòng 5: thẻ định danh trên đầu hồ sơ (chữ cái đầu,
          trạng thái khóa, khoa/tổ chức từ dòng thật), chỉ trình bày. */}
      <section ref={identityRef} tabIndex={-1} aria-label="Định danh người dùng" className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 pt-6 shadow-[var(--his-shadow-sm)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Quản trị · Hồ sơ người dùng</p>
          <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-bold text-[var(--his-ocean-header)]">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
            Chỉ đọc · Dữ liệu thật
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[image:var(--his-gradient-primary)] text-2xl font-extrabold text-white shadow-[var(--his-shadow-md)]">
            {(row.name ?? '').trim().charAt(0).toUpperCase() || '?'}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="break-words text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]">{text(row.name)}</h2>
            <p className="mt-0.5 break-all font-mono text-sm font-semibold text-[var(--his-ocean-primary)]">{text(row.account)}</p>
            <p className="mt-1 text-sm leading-6 text-[var(--his-ocean-text-muted)]">
              {(row.departmentName ?? '').trim() || 'Chưa rõ khoa'}
              {row.organizeName?.trim() ? ` · ${row.organizeName.trim()}` : ''}
            </p>
          </div>
          <span className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3 py-1 text-sm font-bold ${row.locked === true ? 'border-red-200 bg-red-50 text-red-800' : 'border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] text-[var(--his-ocean-header)]'}`}>
            {lockText(row.locked)}{ztText(row.zt)}
          </span>
        </div>
      </section>
      <dl aria-label="Thông tin hồ sơ người dùng" className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-4 shadow-[var(--his-shadow-sm)] sm:grid-cols-2 sm:p-5">
        <Field label="Tài khoản" value={text(row.account)} />
        <Field label="Tên nhân viên" value={text(row.name)} />
        <Field label="Mã nhân viên" value={text(row.gh)} />
        <Field
          label="Khoa"
          value={(row.departmentName ?? '').trim() ? `${(row.departmentName ?? '').trim()} (${text(row.departmentCode)})` : text(row.departmentCode)}
        />
        <Field
          label="Tên tổ chức"
          value={row.organizeName?.trim() || '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Ngôn ngữ" value={languageTypeLabel(row.languageType)} />
        <Field
          label="Trạng thái khóa"
          value={`${lockText(row.locked)}${ztText(row.zt)}`}
        />
      </dl>

      <section aria-labelledby="roles-heading" className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 pt-6 shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Phân quyền · Chỉ đọc</p>
        <h2 id="roles-heading" className="mt-1 flex flex-wrap items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">
          <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
          Vai trò đang giữ
          {roles !== null && !rolesError ? (
            <span role="status" aria-live="polite" className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-3 py-1 text-sm font-bold tabular-nums text-[var(--his-ocean-header)]">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
              {roles.length.toLocaleString('vi-VN')} vai trò
            </span>
          ) : null}
        </h2>
        <p className="mt-1 text-sm leading-6 text-[var(--his-ocean-text-muted)]">Vai trò đọc từ dữ liệu thật của tổ chức hiện tại; mục này chỉ đọc, không gán hoặc bỏ vai trò tại đây.</p>
        <div className="mt-3 rounded-2xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-4 text-sm leading-6 text-[var(--his-ocean-text)] shadow-[var(--his-shadow-sm)]" data-testid="nguoi-dung-roles">
          {rolesError ? (
            <span role="alert" className="flex min-h-[44px] items-center rounded-xl border border-dashed border-[var(--his-ocean-accent)] bg-white px-4 py-3 font-semibold text-[var(--his-ocean-deep)]">Chưa tải được vai trò: {rolesError}</span>
          ) : roles === null ? (
            <span role="status" className="flex min-h-[44px] items-center rounded-xl border border-dashed border-[var(--his-ocean-accent)] bg-white px-4 py-3 font-semibold text-[var(--his-ocean-deep)]">Đang tải vai trò…</span>
          ) : roles.length === 0 ? (
            <span role="status" className="flex min-h-[44px] items-center rounded-xl border border-dashed border-[var(--his-ocean-accent)] bg-white px-4 py-3 font-semibold text-[var(--his-ocean-deep)]">Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.</span>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)]">
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
                  {r.name}
                  {r.code ? <span className="font-normal tabular-nums text-[var(--his-ocean-primary)]">({r.code})</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="sessions-heading" className="relative overflow-hidden rounded-2xl border border-[var(--his-ocean-border)] bg-white p-5 pt-6 shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]" />
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--his-ocean-header)]">Đăng nhập · Chỉ đọc</p>
        <h2 id="sessions-heading" className="mt-1 flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--his-ocean-deep)]">
          <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
          Phiên đang mở
        </h2>
        <p className="mt-3 flex min-h-[44px] items-center rounded-xl border border-dashed border-[var(--his-ocean-accent)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm font-semibold leading-6 text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)]" data-testid="nguoi-dung-sessions">
          Không có điểm cuối nào trả thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="inline-flex min-h-[44px] max-w-full flex-wrap items-center gap-2 rounded-full border border-[var(--his-ocean-border)] bg-white px-3 py-1 text-sm font-semibold text-[var(--his-ocean-header)] shadow-[var(--his-shadow-sm)]">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p>
        <Link prefetch={false}
          href="/quan-tri/nguoi-dung"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--his-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--his-ocean-deep)] shadow-[var(--his-shadow-sm)] transition hover:border-[var(--his-ocean-accent)] hover:bg-[var(--his-ocean-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--his-ocean-primary)] focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-accent)] focus-visible:ring-offset-2"
        >
          <span aria-hidden="true">← </span>Quay lại danh sách người dùng
        </Link>
      </p>
    </div>
  );
}
