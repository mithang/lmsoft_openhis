'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { OceanConfirmDialog } from '@/components/OceanConfirmDialog';
import { errorText } from '@/lib/identity-text';
import {
  buildUpdateAuthPayload,
  parseApplicationOptions,
  parseAuthOrgNodes,
  type AppOption,
  type AuthOrgNode,
} from '@/lib/app-org-auth';

/**
 * Ủy quyền cơ sở cho ứng dụng — dot-3347, parity Application/Organizes
 * gốc Base Web (xem lib/app-org-auth.ts): chọn ứng dụng, tích từng cơ
 * sở đã ủy quyền (Organize_GetAuthOrganizeList?appid=), lưu bằng
 * Application_UpdateAuthOrganizeList; cấp/thu tất cả bằng
 * Application_AuthAllOrganize / Application_AuthCancelAllOrganize.
 * Envelope BFF fail-closed (ok !== true, parser data/count) — dữ liệu
 * lệch shape hiện lỗi, không hiện danh sách rỗng giả để lưu đè.
 */

interface BffBody {
  ok?: boolean;
  data?: unknown;
  count?: unknown;
  error?: string;
}

async function bffGet(action: string, params: Record<string, string>): Promise<BffBody> {
  const qs = new URLSearchParams({ action, ...params });
  const res = await fetch(`/api/base?${qs.toString()}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  });
  const body = (await res.json().catch(() => null)) as BffBody | null;
  if (!res.ok || body?.ok !== true) {
    throw new Error(errorText(body?.error, `Không tải được dữ liệu (HTTP ${res.status})`));
  }
  return body;
}

async function bffPost(action: string, payload: Record<string, unknown>): Promise<string> {
  const res = await fetch('/api/base', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = (await res.json().catch(() => null)) as BffBody | null;
  if (!res.ok || body?.ok !== true) {
    throw new Error(errorText(body?.error, `Thao tác thất bại (HTTP ${res.status})`));
  }
  // Ack ghi đã được BFF chốt {result:{message}} (BaseAckSchema);
  // message rỗng/thiếu vẫn là thành công đã xác nhận, hiện mặc định.
  const result = (body.data as { result?: unknown } | null)?.result;
  const message =
    result && typeof result === 'object'
      ? (result as Record<string, unknown>).message
      : undefined;
  return typeof message === 'string' && message.trim() ? message.trim() : 'Thao tác thành công.';
}

export function AppOrgAuthClient() {
  const [apps, setApps] = useState<AppOption[] | null>(null);
  const [appId, setAppId] = useState('');
  const [orgs, setOrgs] = useState<AuthOrgNode[] | null>(null);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // dot-3359: xác nhận bằng hộp thoại ocean thay hộp thoại trình duyệt;
  // đổi ứng dụng khi đang có thay đổi chưa lưu cũng phải xác nhận
  // (trước đây mất lựa chọn đã tích lặng lẽ), lỗi "chưa chọn cơ
  // sở" gắn vào nhóm danh sách + focus ô tích đầu tiên.
  const [confirmAction, setConfirmAction] = useState<
    'all' | 'cancel-all' | { switchApp: string } | null
  >(null);
  const [groupError, setGroupError] = useState<string | null>(null);
  const appSelectId = useId();
  const searchId = useId();
  const groupErrorId = useId();
  const seq = useRef(0);

  const loadOrgs = useCallback(async (id: string) => {
    const mySeq = ++seq.current;
    setOrgs(null);
    setError(null);
    try {
      const body = await bffGet('Organize_GetAuthOrganizeList', { appid: id });
      if (seq.current !== mySeq) return;
      const nodes = parseAuthOrgNodes(body.data, body.count);
      if (!nodes) throw new Error('Dữ liệu cơ sở ủy quyền trả về không đúng định dạng');
      setOrgs(nodes);
      setChecked(new Set(nodes.filter((n) => n.checked).map((n) => n.id)));
    } catch (e) {
      if (seq.current !== mySeq) return;
      setError(e instanceof Error ? e.message : 'Không tải được danh sách cơ sở');
    }
  }, []);

  // dot-3403 (vòng 10 F3, chuẩn bị L2): tải danh sách ứng dụng tách
  // thành callback để trạng thái lỗi ban đầu có nút tải lại thật.
  const loadApps = useCallback(
    async (alive: () => boolean) => {
      try {
        const body = await bffGet('Application_GetGridJson', {});
        if (!alive()) return;
        const options = parseApplicationOptions(body.data, body.count);
        if (!options) throw new Error('Dữ liệu ứng dụng trả về không đúng định dạng');
        setError(null);
        setApps(options);
        if (options.length > 0) {
          setAppId(options[0].id);
          void loadOrgs(options[0].id);
        }
      } catch (e) {
        if (alive()) setError(e instanceof Error ? e.message : 'Không tải được danh sách ứng dụng');
      }
    },
    [loadOrgs],
  );

  useEffect(() => {
    let alive = true;
    void loadApps(() => alive);
    return () => {
      alive = false;
    };
  }, [loadApps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orgs ?? [];
    return (orgs ?? []).filter((o) =>
      `${o.name} ${o.code ?? ''}`.toLowerCase().includes(q),
    );
  }, [orgs, query]);

  const dirty = useMemo(() => {
    if (!orgs) return false;
    const initial = new Set(orgs.filter((n) => n.checked).map((n) => n.id));
    if (initial.size !== checked.size) return true;
    for (const id of checked) if (!initial.has(id)) return true;
    return false;
  }, [orgs, checked]);

  async function runWrite(action: string, payload: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const message = await bffPost(action, payload);
      setNotice(message);
      await loadOrgs(appId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Thao tác thất bại');
    } finally {
      setBusy(false);
    }
  }

  function switchApp(id: string) {
    setAppId(id);
    setNotice(null);
    setGroupError(null);
    void loadOrgs(id);
  }

  function save() {
    const payload = buildUpdateAuthPayload(appId, [...checked]);
    if (!payload) {
      setGroupError(
        'Chưa chọn cơ sở nào. Hệ thống gốc không lưu danh sách rỗng — muốn thu hết quyền, dùng nút “Hủy tất cả”.',
      );
      requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>('[data-testid^="app-org-auth-check-"]')
          ?.focus();
      });
      return;
    }
    setGroupError(null);
    void runWrite('Application_UpdateAuthOrganizeList', { ...payload });
  }

  if (error && !apps) {
    return (
      <div
        data-testid="app-org-auth-error"
        role="alert"
        className="min-w-0 max-w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
      >
        <p className="break-words font-semibold">Không tải được danh sách ứng dụng</p>
        <p className="mt-1 break-words">{error}</p>
        <button
          type="button"
          data-testid="app-org-auth-retry"
          onClick={() => {
            setError(null);
            void loadApps(() => true);
          }}
          className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[image:var(--his-btn-primary-bg)] px-4 py-2 text-sm font-semibold text-white shadow-[var(--his-shadow-sm)] hover:bg-[image:var(--his-btn-primary-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
        >
          Thử tải lại danh sách
        </button>
      </div>
    );
  }
  if (!apps) {
    return (
      <p
        data-testid="app-org-auth-loading"
        role="status"
        className="min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm text-[var(--his-ocean-text-muted)]"
      >
        <span className="his-crud-spinner" aria-hidden="true" />Đang tải danh sách ứng dụng…
      </p>
    );
  }
  if (apps.length === 0) {
    return (
      <p
        data-testid="app-org-auth-empty" role="status"
        className="min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm leading-6 text-[var(--his-ocean-text-muted)]"
      >
        Chưa có ứng dụng hệ thống nào để ủy quyền cơ sở. Tạo ứng dụng ở mục quản trị bên dưới trước.
      </p>
    );
  }

  return (
    <section aria-label="Ủy quyền cơ sở cho ứng dụng" data-testid="app-org-auth" aria-busy={busy || undefined} className="min-w-0 max-w-full">
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor={appSelectId} className="flex w-full min-w-0 grow basis-64 flex-col gap-1 text-sm font-medium text-[var(--his-ocean-text)]">
          Ứng dụng
          <select
            id={appSelectId}
            data-testid="app-org-auth-app"
            value={appId}
            disabled={busy}
            onChange={(e) => {
              // dot-3359: đang sửa dở mà đổi ứng dụng thì xác nhận
              // bỏ thay đổi trước, không mất lựa chọn lặng lẽ.
              if (dirty && e.target.value !== appId) {
                setConfirmAction({ switchApp: e.target.value });
                return;
              }
              switchApp(e.target.value);
            }}
            className="his-input min-h-[44px] min-w-0 max-w-full text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          >
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.zt === '0' ? ' (đã tắt)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={searchId} className="flex w-full min-w-0 grow basis-56 flex-col gap-1 text-sm font-medium text-[var(--his-ocean-text)]">
          Tìm cơ sở (tên / mã)
          <input
            id={searchId}
            type="search"
            data-testid="app-org-auth-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: bệnh viện"
            className="his-input min-h-[44px] min-w-0 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)]"
          />
        </label>
      </div>

      {error ? (
        <p data-testid="app-org-auth-error" role="alert" className="mt-3 min-w-0 max-w-full break-words rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p data-testid="app-org-auth-notice" role="status" className="mt-3 min-w-0 max-w-full break-words rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)] px-4 py-3 text-sm font-medium leading-6 text-[var(--his-ocean-header)]">
          {notice}
        </p>
      ) : null}

      {!orgs && !error ? (
        <p data-testid="app-org-auth-orgs-loading" role="status" className="mt-3 min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm text-[var(--his-ocean-text-muted)]">
          <span className="his-crud-spinner" aria-hidden="true" />Đang tải danh sách cơ sở…
        </p>
      ) : null}

      {orgs ? (
        <>
          <p className="mt-3 break-words text-sm text-[var(--his-ocean-text-muted)]" data-testid="app-org-auth-count" aria-live="polite">
            Đã ủy quyền {checked.size} / {orgs.length} cơ sở
            {dirty ? (
              <span role="status" className="font-medium text-amber-800">
                {' '}
                — có thay đổi chưa lưu
              </span>
            ) : null}
          </p>
          {groupError ? (
            <p
              id={groupErrorId}
              role="alert"
              data-testid="app-org-auth-group-error"
              className="mt-2 min-w-0 max-w-full break-words rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-6 text-red-700"
            >
              {groupError}
            </p>
          ) : null}
          {orgs.length === 0 ? (
            <p className="mt-2 min-w-0 max-w-full rounded-xl border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] px-4 py-3 text-sm leading-6 text-[var(--his-ocean-text-muted)]">
              Chưa có cơ sở nào đang hoạt động để ủy quyền.
            </p>
          ) : (
            <ul
              role="group"
              aria-label="Danh sách cơ sở ủy quyền"
              aria-describedby={groupError ? groupErrorId : undefined}
              className="mt-2 max-h-96 min-w-0 max-w-full divide-y divide-[var(--his-ocean-border)] overflow-y-auto overflow-x-hidden rounded-xl border border-[var(--his-ocean-border)] bg-white"
            >
              {filtered.map((org) => (
                <li key={org.id}>
                  <label className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-3 px-3 py-2 text-sm text-[var(--his-ocean-text)] hover:bg-[var(--his-ocean-tint)] focus-within:bg-[var(--his-ocean-tint)]">
                    <input
                      type="checkbox"
                      data-testid={`app-org-auth-check-${org.id}`}
                      checked={checked.has(org.id)}
                      disabled={busy}
                      onChange={(e) => {
                        setGroupError(null);
                        setChecked((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(org.id);
                          else next.delete(org.id);
                          return next;
                        });
                      }}
                      className="h-5 w-5 shrink-0 accent-[var(--his-ocean-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
                    />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                      {org.name}
                      {org.code ? (
                        <span className="ml-2 break-all font-mono text-[13px] text-[var(--his-ocean-text-muted)]">{org.code}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li className="break-words px-3 py-3 text-sm leading-6 text-[var(--his-ocean-text-muted)]">
                  Không tìm thấy cơ sở nào khớp từ khóa hiện tại. Xóa từ khóa để xem lại toàn bộ danh sách.
                </li>
              ) : null}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="app-org-auth-save"
              disabled={busy || !dirty}
              onClick={save}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-[var(--his-ocean-primary)] sm:flex-none px-4 py-2 text-sm font-medium text-white hover:bg-[var(--his-ocean-header)] disabled:cursor-not-allowed disabled:bg-[var(--his-ocean-tint)] disabled:text-[var(--his-ocean-text-muted)] disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Lưu ủy quyền
            </button>
            <button
              type="button"
              data-testid="app-org-auth-all"
              disabled={busy}
              onClick={() => setConfirmAction('all')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-[var(--his-control-border)] bg-white px-4 sm:flex-none py-2 text-sm font-semibold text-[var(--his-ocean-primary)] hover:bg-[var(--his-ocean-tint)] hover:text-[var(--his-ocean-deep)] disabled:cursor-not-allowed disabled:bg-[var(--his-ocean-tint)] disabled:text-[var(--his-ocean-text-muted)] disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Ủy quyền tất cả
            </button>
            <button
              type="button"
              data-testid="app-org-auth-cancel-all"
              disabled={busy}
              onClick={() => setConfirmAction('cancel-all')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-red-700 bg-white px-4 sm:flex-none py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:bg-[var(--his-ocean-tint)] disabled:text-[var(--his-ocean-text-muted)] disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--his-ocean-primary)] focus-visible:ring-offset-2"
            >
              Hủy tất cả
            </button>
          </div>
          <p className="mt-2 break-words text-sm leading-6 text-[var(--his-ocean-text-muted)]">
            Bỏ tích hết rồi lưu không được hệ thống gốc chấp nhận — muốn thu hết quyền, dùng nút
            “Hủy tất cả”.
          </p>
        </>
      ) : null}
      <OceanConfirmDialog
        request={
          confirmAction === 'all'
            ? {
                title: 'Ủy quyền tất cả cơ sở',
                message: 'Ủy quyền cho tất cả cơ sở? Ứng dụng sẽ truy cập được mọi cơ sở đang hoạt động.',
                confirmLabel: 'Ủy quyền tất cả',
              }
            : confirmAction === 'cancel-all'
              ? {
                  title: 'Hủy tất cả ủy quyền',
                  message:
                    'Hủy tất cả ủy quyền cơ sở của ứng dụng này? Ứng dụng sẽ không còn truy cập được cơ sở nào.',
                  confirmLabel: 'Hủy tất cả',
                  danger: true,
                }
              : confirmAction
                ? {
                    title: 'Bỏ thay đổi chưa lưu?',
                    message:
                      'Danh sách cơ sở đang có thay đổi chưa lưu. Đổi ứng dụng sẽ hủy bỏ các thay đổi này.',
                    confirmLabel: 'Đổi ứng dụng',
                    danger: true,
                  }
                : null
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action === 'all') {
            void runWrite('Application_AuthAllOrganize', { keyValue: appId });
          } else if (action === 'cancel-all') {
            void runWrite('Application_AuthCancelAllOrganize', { keyValue: appId });
          } else if (action) {
            switchApp(action.switchApp);
          }
        }}
      />
    </section>
  );
}
