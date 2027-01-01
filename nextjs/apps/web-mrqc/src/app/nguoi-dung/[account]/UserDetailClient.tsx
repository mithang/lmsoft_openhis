'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { lockText, type UserRow } from '../UsersClient';
import { heldRolesOf, type HeldRole } from '@/lib/user-roles';

interface DetailResponse {
  ok?: boolean;
  data?: UserRow;
  error?: string;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:gap-4">
      <dt className="w-48 shrink-0 text-sm font-medium text-slate-600">{label}</dt>
      <dd className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-slate-900">{value}</dd>
    </div>
  );
}

function text(v: unknown): string {
  // dot-1865 (fix-forward verify dot-1860): giá trị toàn khoảng trắng
  // (cột char đệm hệ gốc) là trống như '' — hiện '—', giá trị thật giữ
  // nguyên văn kể cả đệm hai đầu, số 0 giữ '0'.
  // dot-2049: object/bool/số không hữu hạn không hiện thô
  // ('[object Object]'/'true'/'Infinity') như SsoAdminGrids dot-2047.
  if (v === null || v === undefined) return '—';
  // dot-2057: cột tên/mã/điểm/trạng thái mã hóa ở đây không có nhãn
  // bool/object — sai kiểu thành '—' như formatCellValue dùng chung,
  // không hiện JSON thô/Có-Không dưới nhãn không khớp.
  if (typeof v === 'boolean' || typeof v === 'object') return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'number' && !Number.isFinite(v)) return '—';
  if (typeof v === 'string' && /^[+-]?(Infinity|NaN)$/.test(v.trim())) return '—';
  return String(v).trim() === '' ? '—' : String(v);
}

/**
 * vòng 13 S2: languageType là MÃ ngôn ngữ của hệ thống gốc — 'en'
 * đã xác minh là Tiếng Anh (mẫu web-base-web/web-or), hiện mã thô
 * dưới nhãn 'Ngôn ngữ' là lệch nghĩa. Mã lạ giữ nguyên mã (chưa có
 * căn cứ dịch), rỗng/sai kiểu hiện '—' như text().
 */
export function languageTypeLabel(v: unknown): string {
  const code = typeof v === 'string' ? v.trim() : '';
  if (!code) return '—';
  if (code === 'en') return 'Tiếng Anh';
  return code;
}

/**
 * Chi tiết người dùng chỉ-đọc (dot-111 #120, MRQC — copy mẫu dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Vai trò đọc thật qua GetRoleList (dot-2026);
 * Session vẫn ghi rõ chưa có dữ liệu — KHÔNG bịa session.
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roles, setRoles] = useState<HeldRole[] | null>(null);
  const [rolesError, setRolesError] = useState<string | null>(null);

  // dot-1629: lỗi tải có nút thử lại đúng tài khoản đang xem (trước đây
  // chỉ có đường quay lại danh sách); phản hồi muộn của tài khoản cũ
  // không ghi đè tài khoản mới.
  const seqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setRow(null);
    setLoadError(null);
    try {
      const r = await fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`, {
        credentials: 'same-origin',
      });
      const body = (await r.json().catch(() => null)) as DetailResponse | null;
      // dot-2136: guard chặt như web-emr dot-2135 — ok:'false'/1 (truthy) không qua.
      if (!r.ok || body?.ok !== true || !body.data || typeof body.data !== 'object' || Array.isArray(body.data)) {
        throw new Error(
          typeof body?.error === 'string' && body.error.trim() ? body.error.trim() :
            (r.status === 401
              ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
              : r.status === 404
                ? `Không tìm thấy người dùng có tài khoản “${account}”.`
                : `Không tải được dữ liệu (HTTP ${r.status})`),
        );
      }
      if (seq !== seqRef.current) return;
      setRow(body.data);
    } catch (e: unknown) {
      if (seq !== seqRef.current) return;
      setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
    }
  }, [account]);

  useEffect(() => {
    void load();
    return () => {
      seqRef.current += 1;
    };
  }, [load]);


  // dot-2026: vai trò đang giữ đọc thật (SsoAdmin GetRoleList gốc,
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
        const body = (await r.json().catch(() => null)) as { ok?: boolean; data?: unknown; count?: unknown; error?: string } | null;
        if (!r.ok || body?.ok !== true) throw new Error(typeof body?.error === 'string' && body.error.trim() ? body.error.trim() : `Không tải được vai trò (HTTP ${r.status})`);
        // BFF đã lọc checkstate>0 thành HeldRole[] + count (parseHeldRoles
        // phía server); dot-2160: data/count lệch shape → lỗi tường minh
        // qua heldRolesOf, không lọc/set trần thành [] giả ("chưa được
        // gán vai trò nào"); [] thật (count 0) giữ nguyên.
        const data = heldRolesOf(body.data, body.count);
        if (!data) throw new Error('Dữ liệu vai trò trả về không đúng định dạng');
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
        <ErrorState title="Không tải được hồ sơ người dùng" description={loadError} onRetry={() => void load()} />
        <p className="mt-4">
          <Link prefetch={false} href="/nguoi-dung" className="inline-flex min-h-[44px] items-center text-sm font-medium text-[#003087] underline hover:text-[#00215C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]">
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
          value={row.departmentName?.trim() ? (row.departmentCode?.trim() ? `${row.departmentName.trim()} (${row.departmentCode.trim()})` : row.departmentName.trim()) : text(row.departmentCode?.trim())}
        />
        <Field
          label="Tên tổ chức"
          value={row.organizeName?.trim() ? row.organizeName.trim() : '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Ngôn ngữ" value={languageTypeLabel(row.languageType)} />
        {/* vòng 17 S2: khóa và trạng thái tài khoản (zt) tách hai
            dòng — trước đây zt gộp trong ngoặc dưới nhãn khóa và
            zt rỗng thì mất hẳn thông tin trạng thái tài khoản. */}
        <Field label="Trạng thái khóa" value={lockText(row.locked)} />
        <Field
          label="Trạng thái tài khoản"
          value={row.zt?.trim() ? (row.zt.trim() === '1' ? 'Đang dùng' : row.zt.trim() === '0' ? 'Ngừng dùng' : `Mã trạng thái ${row.zt.trim()}`) : '—'}
        />
      </dl>

      <section className="mt-6" aria-labelledby="roles-heading">
        <h2 id="roles-heading" className="text-lg font-semibold text-slate-900">
          Vai trò đang giữ
        </h2>
        <div className="mt-1 break-words rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-roles">
          {rolesError ? (
            <span role="alert">Chưa tải được vai trò: {rolesError}</span>
          ) : roles === null ? (
            <span role="status">Đang tải vai trò…</span>
          ) : roles.length === 0 ? (
            <span>Người dùng này chưa được gán vai trò nào trong tổ chức hiện tại.</span>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {roles.map((r) => (
                <li key={r.id} className="max-w-full break-words rounded-md border border-[#D0D7DE] bg-[#F0F4F5] px-3 py-1 text-sm font-medium text-[#003087]">
                  {r.name}
                  {r.code ? <span className="ml-1 font-normal text-[#003087]">({r.code})</span> : null}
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
          Hệ thống gốc chưa cung cấp thông tin phiên đăng nhập.
        </p>
      </section>

      <p className="mt-6 text-sm text-slate-600">
        Nguồn: hồ sơ người dùng từ hệ thống gốc.
      </p>
      <p className="mt-4">
        <Link prefetch={false}
          href="/nguoi-dung"
          className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]"
        >
          ← Quay lại danh sách người dùng
        </Link>
      </p>
    </div>
  );
}
