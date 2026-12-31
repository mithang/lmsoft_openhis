'use client';
// Vòng 83 S3 (a11y): đích nhận tiêu điểm chương trình trong tệp
// này thêm vòng nhấn khi nhận tiêu điểm và đủ bốn lớp viền
// Highlight ở forced-colors — trước đây nhánh tiêu điểm thường
// tắt viền, chỉ còn viền bàn phím nên sau bấm chuột vô hình.
import { friendlyErrorMessage } from '@his-next/i18n';
import { errorText } from '@/lib/identity-text';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Mau3ErrorState as ErrorState, Mau3LoadingState as LoadingState } from '@/components/Mau3States';
import { lockText, ztText, type UserRow } from '../UsersClient';
import { parseHeldRoles, type HeldRole } from '@/lib/user-roles';
import { languageTypeLabel } from '@/lib/code-labels';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  // Vòng 37 S4 mẫu 3: mỗi trường là ô trắng viền xám, nhãn xám,
  // giá trị chữ tối — không thẻ màu.
  return (
    <div className="flex min-h-[44px] min-w-0 flex-col justify-start gap-0.5 rounded-sm border border-[#D0D7DE] bg-white px-4 py-3 text-left shadow-none">
      <dt className="text-sm font-bold text-[#42525E]">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm font-semibold leading-6 tabular-nums text-[#1F2A33] [overflow-wrap:anywhere]">{value}</dd>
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
      <div ref={errorRef} tabIndex={-1} role="group" aria-label="Lỗi tải hồ sơ người dùng" data-testid="nguoi-dung-detail-error" className="w-full min-w-0 max-w-none rounded-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <ErrorState title="Không tải được hồ sơ người dùng" description={loadError} onRetry={() => { retryFocusRef.current = true; setReloadSeq((n) => n + 1); }} />
        <p className="mt-4">
          <Link prefetch={false} href="/quan-tri/nguoi-dung" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2">
            <span aria-hidden="true">← </span>Quay lại danh sách người dùng
          </Link>
        </p>
      </div>
    );
  }
  if (row === null) {
    return (
      <div data-testid="nguoi-dung-detail-loading" className="w-full min-w-0 max-w-none rounded-sm border border-[#D0D7DE] bg-white p-5 shadow-none">
        <LoadingState label="Đang tải hồ sơ người dùng…" />
      </div>
    );
  }

  return (
    <div data-testid="nguoi-dung-detail" className="w-full min-w-0 max-w-none space-y-4">
      {/* Vòng 37 S4 mẫu 3: hồ sơ trắng viền xám, xanh #003087 duy nhất;
          thẻ định danh (chữ cái đầu, trạng thái khóa, khoa/tổ chức từ
          dòng thật) chỉ đổi trình bày. */}
      <section ref={identityRef} tabIndex={-1} aria-label="Định danh người dùng" className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white p-5 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] focus-visible:forced-colors:outline-[Highlight]">
        <div className="mb-4 flex w-full min-w-0 max-w-none flex-col items-start gap-2 bg-white text-left">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Quản trị · Hồ sơ người dùng</p>
          <span className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold text-[#003087] shadow-none">
            Chỉ đọc · Dữ liệu thật
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm bg-[#003087] text-2xl font-bold text-white shadow-none">
            {(row.name ?? '').trim().charAt(0).toUpperCase() || '?'}
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="break-words text-xl font-bold tracking-tight text-[#1F2A33]">{text(row.name)}</h2>
            <p className="mt-0.5 break-all font-mono text-sm font-semibold text-[#003087]">{text(row.account)}</p>
            <p className="mt-1 text-sm leading-6 text-[#5A6B76]">
              {(row.departmentName ?? '').trim() || 'Chưa rõ khoa'}
              {row.organizeName?.trim() ? ` · ${row.organizeName.trim()}` : ''}
            </p>
          </div>
          <span className={`flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-l-4 px-4 py-2 text-left text-sm font-bold shadow-none ${row.locked === true ? 'border-[#D0D7DE] border-l-[#B91C1C] bg-white text-[#B91C1C]' : 'border-[#D0D7DE] border-l-[#003087] bg-white text-[#1F2A33]'}`}>
            {lockText(row.locked)}{ztText(row.zt)}
          </span>
        </div>
      </section>
      <dl aria-label="Thông tin hồ sơ người dùng" className="grid grid-cols-1 gap-3 rounded-sm border border-[#D0D7DE] bg-white p-4 shadow-none sm:grid-cols-2 sm:p-5">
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

      <section aria-labelledby="roles-heading" className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white p-5 shadow-none">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Phân quyền · Chỉ đọc</p>
        <h2 id="roles-heading" className="mt-1 flex flex-wrap items-center gap-2.5 text-lg font-bold tracking-tight text-[#1F2A33]">
          Vai trò đang giữ
          {roles !== null && !rolesError ? (
            <span role="status" aria-live="polite" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left text-sm font-bold tabular-nums text-[#003087] shadow-none">
              {roles.length.toLocaleString('vi-VN')} vai trò
            </span>
          ) : null}
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#5A6B76]">Vai trò đọc từ dữ liệu thật của tổ chức hiện tại; mục này chỉ đọc, không gán hoặc bỏ vai trò tại đây.</p>
        <div className="mt-3 rounded-sm border border-[#D0D7DE] bg-white p-4 text-sm leading-6 text-[#1F2A33] shadow-none" data-testid="nguoi-dung-roles">
          {rolesError ? (
            <span role="alert" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#B91C1C] bg-white px-4 py-3 text-left font-semibold text-[#B91C1C] shadow-none">Chưa tải được vai trò: {rolesError}</span>
          ) : roles === null ? (
            <span role="status" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left font-semibold text-[#1F2A33] shadow-none">Đang tải vai trò…</span>
          ) : roles.length === 0 ? (
            <span role="status" className="flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left font-semibold text-[#1F2A33] shadow-none">Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.</span>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="flex min-h-[44px] w-full min-w-0 max-w-none items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-2 text-left font-semibold text-[#1F2A33] shadow-none">
                  {r.name}
                  {r.code ? <span className="font-normal tabular-nums text-[#003087]">({r.code})</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="sessions-heading" className="w-full max-w-none rounded-sm border border-[#D0D7DE] bg-white p-5 shadow-none">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#003087]">Đăng nhập · Chỉ đọc</p>
        <h2 id="sessions-heading" className="mt-1 flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#1F2A33]">
          Phiên đang mở
        </h2>
        <p className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-semibold leading-6 text-[#1F2A33] shadow-none" data-testid="nguoi-dung-sessions">
          Không có điểm cuối nào trả thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="flex min-h-[44px] w-full min-w-0 max-w-none flex-wrap items-center gap-2 break-words rounded-sm border border-[#D0D7DE] border-l-4 border-l-[#003087] bg-white px-4 py-3 text-left text-sm font-semibold text-[#003087] shadow-none">
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p>
        <Link prefetch={false}
          href="/quan-tri/nguoi-dung"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[#768692] bg-white px-4 text-sm font-semibold text-[#1F2A33] shadow-none transition-colors hover:border-[#003087] hover:bg-[#F0F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2"
        >
          <span aria-hidden="true">← </span>Quay lại danh sách người dùng
        </Link>
      </p>
    </div>
  );
}
