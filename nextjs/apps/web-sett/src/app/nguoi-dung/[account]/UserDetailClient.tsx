'use client';
import { friendlyErrorMessage } from '@his-next/i18n';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, LoadingState } from '@his-next/ui-web';
import { lockText, type UserRow } from '../UsersClient';
import { bffErrorText, bffKeyText, bffObject } from '@/lib/bff-envelope';

// dot-1764: envelope BFF chưa tin cậy — unknown + bffObject/guard.
interface DetailResponse {
  ok?: unknown;
  data?: unknown;
  error?: unknown;
}

const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** Chỉ 12 field UserRow đã khai (khớp allowlist strip dot-1754 phía BFF);
 * field lạ/object/số runtime không thành hồ sơ giả. */
function toUserRow(data: Record<string, unknown>): UserRow {
  return {
    gh: strOrNull(data.gh),
    name: strOrNull(data.name),
    departmentCode: strOrNull(data.departmentCode),
    departmentName: strOrNull(data.departmentName),
    organizeId: strOrNull(data.organizeId),
    organizeName: strOrNull(data.organizeName),
    id: strOrNull(data.id),
    topOrganizeId: strOrNull(data.topOrganizeId),
    account: strOrNull(data.account),
    languageType: strOrNull(data.languageType),
    locked: typeof data.locked === 'boolean' ? data.locked : null,
    zt: bffKeyText(data.zt),
  };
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
  // dot-1575: như cell danh mục — object/array/bool/toàn khoảng trắng/
  // Infinity không hiện thô; chuỗi thật + số hữu hạn (mã) giữ nguyên.
  // dot-1920: chuỗi đệm quanh trim như formatTextValue dot-1909 (ô
  // tài khoản/tên/mã khoa dòng thô; bffKeyText anh em đã trim từ trước,
  // vd departmentName hiện "( KS01 )" lệch departmentCode đệm).
  if (typeof v === 'string') return v.trim() === '' ? '—' : v.trim();
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return '—';
}

/**
 * Chi tiết người dùng chỉ-đọc (dot-114 #126 — copy mẫu dot-56 #61): hồ sơ đầy đủ từ row thật qua
 * BFF GET /api/nguoi-dung/[account]. Mục Role và Session ghi rõ chưa có dữ
 * liệu — KHÔNG bịa role, KHÔNG bịa session.
 */
export function UserDetailClient({ account }: { account: string }) {
  const [row, setRow] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setRow(null);
    setLoadError(null);
    fetch(`/api/nguoi-dung/${encodeURIComponent(account)}`, { credentials: 'same-origin' })
      .then(async (r) => {
        const body = (await r.json().catch(() => null)) as DetailResponse | null;
        // dot-1611: data mảng/chuỗi/số không thành hồ sơ giả; error
        // object/blank không crash panel.
        const data = bffObject(body?.data);
        if (!r.ok || !body?.ok || !data) {
          throw new Error(
            bffErrorText(
              body?.error,
              r.status === 401
                ? 'Phiên đăng nhập đã hết hạn — đăng nhập lại.'
                : r.status === 404
                  ? `Không tìm thấy người dùng có tài khoản “${account}”.`
                  : `Không tải được dữ liệu (HTTP ${r.status})`,
            ),
          );
        }
        if (!cancelled) setRow(toUserRow(data));
      })
      .catch((e: unknown) => {
        if (!cancelled) setLoadError(friendlyErrorMessage(e, 'Không tải được dữ liệu'));
      });
    return () => {
      cancelled = true;
    };
  }, [account]);

  if (loadError) {
    return (
      <div data-testid="nguoi-dung-detail-error">
        <ErrorState title="Không tải được hồ sơ người dùng" description={loadError} />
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
          value={bffKeyText(row.departmentName) ? `${bffKeyText(row.departmentName)} (${text(row.departmentCode)})` : text(row.departmentCode)}
        />
        <Field label="Mã tổ chức" value={text(row.organizeId)} />
        <Field
          label="Tên tổ chức"
          value={bffKeyText(row.organizeName) ?? '— (dữ liệu gốc trống — xem ghi chú ở trang danh sách)'}
        />
        <Field label="Mã người dùng" value={text(row.id)} />
        <Field label="Tổ chức cấp trên" value={text(row.topOrganizeId)} />
        <Field label="Ngôn ngữ" value={text(row.languageType)} />
        <Field
          label="Trạng thái khóa"
          value={`${lockText(row.locked)}${bffKeyText(row.zt) ? ` (${bffKeyText(row.zt) === '1' ? 'Đang dùng' : bffKeyText(row.zt) === '0' ? 'Ngừng dùng' : `Trạng thái ${bffKeyText(row.zt)}`})` : ''}`}
        />
      </dl>

      <section className="mt-6" aria-labelledby="roles-heading">
        <h2 id="roles-heading" className="text-lg font-semibold text-slate-900">
          Vai trò đang giữ
        </h2>
        <p className="mt-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700" data-testid="nguoi-dung-roles">
          Chưa có dữ liệu — chưa làm.
        </p>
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
