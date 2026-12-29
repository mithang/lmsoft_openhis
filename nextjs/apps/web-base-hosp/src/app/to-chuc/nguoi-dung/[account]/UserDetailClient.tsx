'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { lockText, type UserRow } from '../UsersClient';
import { parseHeldRoles, type HeldRole } from '@/lib/user-roles';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="his-detail-item flex min-w-0 flex-col gap-1 rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-[#F4F9FC]/50 p-3.5 shadow-sm ring-1 ring-slate-200/50">
      <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">{label}</dt>
      <dd className="min-w-0 break-all text-sm font-semibold leading-relaxed text-slate-900">{value}</dd>
    </div>
  );
}

function text(v: unknown): string {
  // dot-1962: gia tri đệm/trắng đệm hiện nguyên van/o trong
  // (UsersClient đã trim zt dot-1941, trang chi tiết con sót).
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity'); chuỗi đệm trim như cũ.
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/**
 * Chi tiết người dùng chỉ-đọc (dot-114 #126 — copy mẫu dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Vai trò đọc thật qua Role_GetRoleList (dot-2025);
 * Session vẫn ghi rõ chưa có dữ liệu — KHÔNG bịa session.
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roles, setRoles] = useState<HeldRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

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
            typeof body?.error === 'string' && body.error.trim() ? body.error.trim() :
              (r.status === 401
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
  }, [account]);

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
        if (!r.ok || body?.ok !== true) throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không tải được vai trò (HTTP ${r.status})`);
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
      <div data-testid="nguoi-dung-detail-error">
        <ErrorState title="Không tải được hồ sơ người dùng" description={loadError} />
        <p className="mt-4">
          <Link prefetch={false} href="/to-chuc/nguoi-dung" className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2">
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
      <dl className="his-detail-card tc5-detail grid gap-3 rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-md ring-1 ring-slate-200/60 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
        <Field label="Tài khoản" value={text(row.account)} />
        <Field label="Tên nhân viên" value={text(row.name)} />
        <Field label="Mã nhân viên" value={text(row.gh)} />
        <Field
          label="Khoa"
          value={row.departmentName?.trim() ? `${row.departmentName.trim()} (${text(row.departmentCode)})` : text(row.departmentCode)}
        />
        <Field label="Mã tổ chức" value={text(row.organizeId)} />
        <Field
          label="Tên tổ chức"
          value={row.organizeName?.trim() ? row.organizeName.trim() : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Mã người dùng" value={text(row.id)} />
        <Field label="Tổ chức cấp trên" value={text(row.topOrganizeId)} />
        <Field label="Ngôn ngữ" value={text(row.languageType)} />
        <Field
          label="Trạng thái khóa"
          value={`${lockText(row.locked)}${row.zt?.trim() ? ` (${row.zt.trim() === '1' ? 'Đang dùng' : row.zt.trim() === '0' ? 'Ngừng dùng' : `Trạng thái ${row.zt.trim()}`})` : ''}`}
        />
      </dl>

      <section className="his-detail-card tc5-detail mt-6 rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-md ring-1 ring-slate-200/60 sm:p-5" aria-labelledby="roles-heading">
        <h2 id="roles-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
          Vai trò đang giữ
        </h2>
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-inner" data-testid="nguoi-dung-roles">
          {rolesError ? (
            <span>Chưa tải được vai trò: {rolesError}</span>
          ) : roles === null ? (
            <span role="status">Đang tải vai trò…</span>
          ) : roles.length === 0 ? (
            <span>Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.</span>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#C7DFEE] bg-gradient-to-br from-[#F4F9FC] to-[#E3F0F7] px-3.5 py-1 font-semibold text-[#062F49] shadow-sm ring-1 ring-[#E3F0F7]"><span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A5C8C]" />
                  {r.name}
                  {r.code ? <span className="ml-1 font-normal text-[#0A4D73]">({r.code})</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="his-detail-card tc5-detail mt-6 rounded-3xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 shadow-md ring-1 ring-slate-200/60 sm:p-5" aria-labelledby="sessions-heading">
        <h2 id="sessions-heading" className="text-lg font-semibold text-slate-900 text-xl font-extrabold tracking-tight">
          Phiên đang mở
        </h2>
        <p className="mt-3 rounded-2xl border border-amber-200 border-l-4 border-l-amber-500 bg-gradient-to-b from-amber-50 to-white px-4 py-3 text-sm font-medium text-amber-950 shadow-sm" data-testid="nguoi-dung-sessions">
          Không có điểm cuối nào trả thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="mt-6 text-sm text-slate-600">
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p className="mt-4">
        <Link prefetch={false}
          href="/to-chuc/nguoi-dung"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 rounded-xl bg-white shadow-sm hover:border-[#0A5C8C] hover:text-[#062F49] focus-visible:ring-2 focus-visible:ring-[#0A5C8C] focus-visible:ring-offset-2"
        >
          ← Quay lại danh sách người dùng
        </Link>
      </p>
    </div>
  );
}
